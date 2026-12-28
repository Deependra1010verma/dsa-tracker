import test from "node:test";
import assert from "node:assert/strict";
import {studyDayKey,validStudyTimeZone,zoneFormatter} from "../src/api/studyCalendar";
import {localDate} from "../src/api/career/calendar";

test("reusing civil date formatters preserves each zone, midnight, DST and invalid dates",()=>{
  const formatter=zoneFormatter({});
  const first=formatter("Asia/Kolkata");
  assert.equal(formatter("Asia/Kolkata"),first);
  assert.equal(validStudyTimeZone("invalid/zone"),false);
  for(const time of ["2026-03-08T07:00Z","2026-11-01T06:00Z","2026-12-28T18:29:59Z","2026-12-28T18:30:00Z"]){
    for(const timeZone of ["Asia/Kolkata","America/New_York","Pacific/Auckland","UTC"]){
      const date=new Date(time);
      const expected=date.toLocaleDateString("en-CA",{timeZone});
      assert.equal(studyDayKey(date,timeZone),expected);
      assert.equal(localDate(date,timeZone),expected);
    }
  }
  for(let index=0;index<20;index++)formatter(Intl.supportedValuesOf("timeZone")[index]);
  assert.notEqual(formatter("Asia/Kolkata"),first);
  assert.equal(studyDayKey(new Date(NaN),"UTC"),"Invalid Date");
});
