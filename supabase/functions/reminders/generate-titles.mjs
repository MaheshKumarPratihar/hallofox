import { writeFileSync } from "node:fs";
import { course } from "../../../web/app/course.ts";
const titles = Object.fromEntries(
  Object.entries(course).flatMap(([level, lessons]) =>
    lessons.map(([title], i) => [level + "-" + i, title]),
  ),
);
writeFileSync(
  new URL("./titles.json", import.meta.url),
  JSON.stringify(titles, null, 2) + "\n",
);
