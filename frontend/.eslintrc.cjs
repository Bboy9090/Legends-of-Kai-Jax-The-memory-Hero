// Standalone ESLint root for the Game Hub frontend (CRA/CRACO app).
//
// Without `root: true` here, ESLint's config resolution walks up past this
// directory and picks up the monorepo's own ../.eslintrc.cjs (intended for
// the apps/web TypeScript app). That file also declares the `react-hooks`
// plugin, but resolves it from the monorepo root's node_modules, which is a
// different copy/version than the one react-scripts/craco resolve from
// frontend/node_modules. ESLint then refuses to run with:
//   "Plugin react-hooks was conflicted between "../.eslintrc.cjs" and
//    BaseConfig » plugin:react-hooks/recommended"
// Declaring this app as its own ESLint root keeps its lint config (CRA's
// built-in "react-app" rules plus craco.config.js's eslint.configure block)
// fully self-contained, so there is only ever one resolved react-hooks
// plugin instance.
// Intentionally empty beyond `root: true`: react-scripts' ESLintWebpackPlugin
// supplies its own base config (CRA's "react-app" rules) programmatically,
// not via filesystem .eslintrc discovery, and craco.config.js's own
// `eslint.configure` block layers the react-hooks rules on top of that. This
// file's only job is to stop the upward directory walk at this boundary.
module.exports = {
  root: true,
};
