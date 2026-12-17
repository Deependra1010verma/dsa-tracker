// The list projection keeps occurrence IDs and revision metadata. Topic
// descriptions and problem details remain on their existing endpoints.
type TopicRef = { _id: unknown };

export type CompactProblemList<Row, Topic> = {
  format: 1;
  topics: Topic[];
  rows: (Omit<Row, "topic"> & { topicIndex: number })[];
};

export function packProblemList<Topic extends TopicRef, Row extends { topic: Topic | null }>(
  problems: Row[],
): CompactProblemList<Row, Topic | null> {
  const topics: (Topic | null)[] = [];
  const indexes = new Map<string, number>();
  const rows = problems.map(({ topic, ...fields }) => {
    const key = topic ? String(topic._id) : "";
    let topicIndex = indexes.get(key);
    if (topicIndex === undefined) {
      topicIndex = topics.length;
      topics.push(topic);
      indexes.set(key, topicIndex);
    }
    return { ...fields, topicIndex };
  });
  return { format: 1, topics, rows };
}

export function unpackProblemList<Topic, Row extends { topic: Topic }>(
  response: CompactProblemList<Row, Topic> | { problems: Row[] },
): Row[] {
  // An older API ignores the additive view parameter and returns the old brief.
  if ("problems" in response && Array.isArray(response.problems)) return response.problems;
  if (!("format" in response) || response.format !== 1 ||
    !Array.isArray(response.rows) || !Array.isArray(response.topics)) {
    throw new Error("Unexpected problem list format. Refresh the workspace and retry.");
  }
  return response.rows.map(({ topicIndex, ...fields }) => {
    if (!Number.isInteger(topicIndex) || topicIndex < 0 || topicIndex >= response.topics.length) {
      throw new Error("Unexpected problem topic in the list. Retry the workspace read.");
    }
    return { ...fields, topic: response.topics[topicIndex] } as unknown as Row;
  });
}
