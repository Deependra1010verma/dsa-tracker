import { weekView } from "./planning.js";
import { Career, memoryCareer } from "../career/model.js";
import { claimBlock } from "./plannedStart.js";
import type { Journal } from "../career/contract.js";
import { activityMatches } from "./activity.js";
import { Router } from "express";
import {
  defaults,
  fillPlan,
  validSettings,
  type Settings,
  type Session,
} from "./contract.js";
import { recommend, type Evidence } from "./engine.js";
import {
  memoryTutor,
  TutorSession,
  TutorError,
  changeSession,
  validCommand,
} from "./session.js";
import { studyDayKey } from "../studyCalendar.js";
import { config } from "../config.js";

// Generate variable-length activities against the time left after fixed items.
function remaining(settings: Settings, session: Session | null) {
  const spent =
    session?.items.reduce(
      (t, i) => t + (i.state === "pending" ? 0 : i.minutes),
      0,
    ) ?? 0;
  return { ...settings, minutes: Math.max(5, settings.minutes - spent) };
}
export function tutorRoutes(
  memory: () => boolean,
  evidence: () => Promise<Evidence>,
) {
  const r = Router();
  const get = (id: string) =>
    memory()
      ? Promise.resolve(memoryTutor.get(id) ?? null)
      : TutorSession.findById(id).lean<Session>();
  r.use((_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  r.get("/", async (req, res) => {
    const now = new Date(),
      zone = res.locals.studyTimeZone;
    const { bookmark, preview, round, ...query } = req.query;
    if (round !== undefined && (typeof round !== "string" || !/^[a-f0-9-]{36}$/.test(round))) {
      res.status(400).json({message:"Invalid interview round."});
      return;
    }
    // The Vercel /api/:path* rewrite forwards its unused capture as a query
    // parameter. Strip only this endpoint's exact routing value on Vercel.
    if (config.vercel && query.path === "tutor") delete query.path;
    if (
      bookmark !== undefined &&
      (typeof bookmark !== "string" ||
        !/^[a-z]+:[a-z0-9-]{1,100}$/.test(bookmark))
    ) {
      res.status(400).json({ message: "Invalid curriculum bookmark." });
      return;
    }
    const requested = Object.keys(query).length
      ? { ...query, minutes: Number(query.minutes) }
      : null;
    if (requested && !validSettings(requested)) {
      res
        .status(400)
        .json({ message: "Choose valid time and study preferences." });
      return;
    }
    const [history, input] = await Promise.all([
      memory()
        ? Promise.resolve(
            [...memoryTutor.values()].sort((a, b) =>
              b.updatedAt.localeCompare(a.updatedAt),
            ),
          )
        : TutorSession.find({
            $or: [
              { active: true },
              {
                updatedAt: {
                  $gte: new Date(+now - 48 * 3600000).toISOString(),
                },
              },
            ],
          })
            .sort({ updatedAt: -1 })
            .lean<Session[]>(),
      evidence(),
    ]);
    const active = history.find((s) => s.active) ?? null;
    const last =
      active ??
      history[0] ??
      (!memory()
        ? await TutorSession.findOne().sort({ updatedAt: -1 }).lean<Session>()
        : null);
    const settings: Settings = (preview === "adjust" && active && requested
      ? requested
      : active?.settings) ??
      requested ??
      last?.settings ?? {
        ...defaults,
        minutes: input.preferences?.sessionSize === "short" ? 10 : 20,
      };
    // A direct debrief may already have a scheduled block. Resolve only an owned round.
    const rehearsal = !active && round && input.career?.rounds.some(r =>
      r.id === round && r.defense && r.ids[0] === bookmark
    ) ? "defense/" + round : undefined;
    const result = recommend(
      input,
      preview === "adjust" ? remaining(settings, active) : settings,
      now,
      zone,
      history,
      [
        ...(rehearsal ? [rehearsal] : []),
        ...(bookmark ? ["bookmark/" + bookmark] : []),
        ...(active?.items.map((i) => i.key) ?? []),
      ],
      preview === "adjust" ? undefined : active,
    );
    const plan = fillPlan(
      result.cards,
      settings.minutes,
      settings.context === "mixed",
    );
    const selected = new Set([
      ...(active?.items.map((i) => i.key) ?? []),
      ...plan.map((c) => c.key),
    ]);
    // Keep alternatives from different subjects and prerequisite options available in busy workspaces.
    const byGroup = new Map<string, number>();
    const cards = result.cards.filter((c) => {
      const group = c.domain + "/" + c.category;
      const count = byGroup.get(group) ?? 0;
      byGroup.set(group, count + 1);
      return c.key === rehearsal || selected.has(c.key) || count < 5;
    });
    const ended = history.filter(
      (s) =>
        !s.active && studyDayKey(new Date(s.updatedAt), zone) === result.day,
    );
    const matches = activityMatches(
      input,
      active ? [active, ...ended] : ended,
      now,
    );
    res.json({
      ...result,
      week: weekView(input, now, zone),
      cards,
      settings,
      session: active,
      plan: plan.map((c) => c.key),
      matches,
      ended: ended.map((s) => ({ id: s._id, items: s.items })),
    });
  });
  r.post("/", async (req, res) => {
    const cmd: unknown = req.body;
    if (!validCommand(cmd)) {
      res.status(400).json({ message: "Invalid tutor session command." });
      return;
    }
    const input =
      cmd.action === "start" ||
      cmd.action === "replace" ||
      cmd.action === "adjust"
        ? await evidence()
        : undefined;
    try {
      for (let i = 0; i < 3; i++) {
        const old = await get(cmd.session);
        const settings =
          cmd.action === "adjust"
            ? remaining(cmd.settings!, old)
            : (old?.settings ?? cmd.settings ?? defaults);
        const cards = input
          ? recommend(
              input,
              settings,
              new Date(),
              res.locals.studyTimeZone,
              [],
              cmd.keys ?? (cmd.replacement ? [cmd.replacement] : []),
            ).cards
          : [];
        const next = changeSession(old, cmd, cards, new Date());
        if (old && cmd.action === "adjust" && input && next !== old) {
          const matches = activityMatches(input, [old], new Date())[old._id];
          if (old.items.some((i) => i.state === "pending" && matches[i.key]))
            throw new TutorError(
              "New work was recorded. Confirm or skip that activity before adjusting.",
            );
        }
        if (next === old) {
          res.json({ session: old });
          return;
        }
        if (memory()) {
          if ((memoryTutor.get(cmd.session) ?? null) !== old) continue;
          if (!old && [...memoryTutor.values()].some((s) => s.active))
            throw new TutorError("Resume or end your current session first.");
          if (!old) {
            const j = memoryCareer.get("career@1");
            const event = claimBlock(j, cmd, next.startedAt);
            if (j && event)
              memoryCareer.set("career@1", {
                ...j,
                events: [...j.events, event],
              });
          }
          memoryTutor.set(cmd.session, next);
        } else if (old) {
          const saved = await TutorSession.replaceOne(
            { _id: old._id, revision: old.revision },
            next,
          );
          if (!saved.modifiedCount) continue;
        } else {
          try {
            await TutorSession.init();
            const journal = await Career.findById("career@1").lean<Journal>();
            const event = claimBlock(journal, cmd, next.startedAt);
            if (event) {
              await Career.db.transaction(
                async (session) => {
                  const saved = await Career.updateOne(
                    {
                      _id: "career@1",
                      events: { $size: event.command.expected },
                    },
                    { $push: { events: event } },
                    { session },
                  );
                  if (!saved.modifiedCount)
                    throw new TutorError(
                      "The confirmed schedule changed. Refresh the schedule.",
                    );
                  await TutorSession.create([next], { session });
                },
                { writeConcern: { w: "majority" } },
              );
            } else {
              await TutorSession.create(next);
            }
          } catch (err) {
            if (err instanceof TutorError && (await get(cmd.session))) continue;
            if ((err as { code?: number }).code !== 11000) throw err;
            if (await get(cmd.session)) continue;
            throw new TutorError(
              "Another session is active. Reload to resume it.",
            );
          }
        }
        res.json({ session: next });
        return;
      }
      throw new TutorError(
        "A competing session edit was saved. Reload and compare.",
      );
    } catch (err) {
      if (err instanceof TutorError)
        res.status(err.status).json({ message: err.message });
      else throw err;
    }
  });
  return r;
}
