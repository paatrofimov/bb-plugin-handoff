# bb-plugin-handoff

A [bb](https://getbb.app) plugin: a **Handoff** button in the thread composer starts a new thread on any model
you pick, and every handoff is nested under the thread it continues, level by level. See
[PLUGIN_OVERVIEW.md](PLUGIN_OVERVIEW.md) for the behavior.

## Install

```sh
bb plugin install https://github.com/paatrofimov/bb-plugin-handoff.git
```

## Develop

```sh
npm install --include=dev
bb plugin build .
bb plugin install .
```

After editing, run `bb plugin build .` and `bb plugin reload handoff`. Its log: `bb plugin logs handoff`.

## License

[MIT](LICENSE)
