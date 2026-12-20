// Who a release thanks (scripts/changelog.mjs): people outside the project who wrote some of it.
// Never the repo owner, a bot or an AI tool.

const NOT_A_PERSON = /\[bot\]|^app\/|\bbot\b|dependabot|claude|anthropic|copilot|codex|openai|chatgpt|cursor|devin|gemini|jules|aider|sweep|codeium|windsurf|tabnine|amazon-?q/i

/**
 * @param {string | undefined} login
 * @param {string} owner
 */
export const isOutsidePerson = (login, owner) => Boolean(login) && login.toLowerCase() !== owner.toLowerCase() && !NOT_A_PERSON.test(login)

// Only GitHub's own noreply address names an account: "<id>+<login>@users.noreply.github.com".
const NAMES_AN_ACCOUNT = /^(.*)<(?:\d+\+)?([^@<>\s]+)@users\.noreply\.github\.com>$/i

/**
 * The GitHub logins among a commit's "Co-authored-by" values ("Name <address>").
 * @param {string[]} coAuthors
 * @returns {string[]}
 */
export function coAuthorLogins(coAuthors) {
  return coAuthors
    .map((coAuthor) => NAMES_AN_ACCOUNT.exec(coAuthor.trim()))
    .filter((named) => named && !NOT_A_PERSON.test(named[1]))
    .map((named) => named[2])
}
