// Starts the Stash window.
(() => {
  const { themes, list, current, options } = Stash;
  list.load();
  if (!options.inTab) current.find();
  themes.follow(options.showTheme).then(() => Stash.dom.$("q").focus());
})();
