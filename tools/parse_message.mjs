
import * as core from "@actions/core";
import * as github from "@actions/github";
import pack from '../package.json' with { type: 'json' };

function trim(array) {
  while (["", "\n"].includes(array[0])) {
    array.shift();
  }
  while (["", "\n"].includes(array[array.length - 1])) {
    array.pop();
  }
}
const COMMIT_REGEX = /\[[A-Z]{3}\]/;

try {
  /** @type {String} */
  const commit_message = github.context.payload.head_commit.message;
  let lines = commit_message.split("\n");
  const title = lines.shift();

  const commitLines = lines.filter((line) => !!line.match(COMMIT_REGEX));
  trim(commitLines);

  const version = pack.version;

  core.setOutput("title", title);
  core.setOutput("version", version);
  core.setOutput("body", commitLines.join("\n"));
  core.setOutput("prerelease", version.includes("alpha"));
} catch (error) {
  core.setFailed(error.message);
}
