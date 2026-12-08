# Wizard flow registry

`config.custom.wizardFlows` is an array of flow registrations. Other Payload plugins append entries through `config.custom`. The site supplies its own flows through the `flows` option on `wizardsPlugin`. Wizards reads the site's flows first, then the registry in array order.

## Entry shape

These types come from [src/types.ts](../../src/types.ts).

```ts
export type Slot = { code: string } | { steps: string }
export type Flow = { slots: Slot[] }
export type FlowRegistration = { owner: string; flows: Record<string, Flow> }
```

- `owner` labels the registration in errors. Wizards converts it with `String`. A missing or null owner becomes `'a plugin'`. The string type is unchecked.
- `flows` maps flow IDs to definitions. Wizards reads its own enumerable string keys with `Object.entries`. The map shape and ID format are unchecked.
- `slots` must be a non-empty array. Its order controls the order of the resolved slots.
- `code` names a step the site renders. `flowSteps` emits a code slot when the property is present. The value type and repeated code names are unchecked.
- `steps` names a group of active content steps in the flow. `flowSteps` matches the group by exact equality. Registration leaves the value type and group existence unchecked.

## Validation and failures

A missing or non-array registry is silently ignored. An entry with missing or null `flows` contributes nothing.

Missing, empty, or non-array `slots` causes an error. Repeating a `steps` value within one flow also causes an error. This check includes slots that have both properties. When resolving the slots, `code` takes precedence. Wizards leaves the slot union unchecked. A null or primitive slot throws during the `steps` property check.

A repeated flow ID throws if the previous owner label is truthy. The error names the flow and both owners, even if the labels match. An empty previous owner label lets a later registration replace the flow. The owner table is a plain object, so IDs such as `toString` can trigger the duplicate error on their first registration.

## When the registry is read

Wizards reads the registry in [its `onInit` hook](../../src/plugin.ts) before calling the incoming config's `onInit`. A registry error stops that startup hook. Populate the registry while building the config so the startup check sees it.

Each [`flowsOf` call](../../src/steps.ts) rebuilds the merged registry. [`flowSteps`](../../src/steps.ts) calls it after resolving scope and before looking up the requested flow. A bad entry can make reads for other flows throw. [`answersFor`](../../src/steps.ts) calls `flowSteps` and reports registry errors as `{ ok: false, problem: 'unknownFlow' }`.

## Example

In the registering plugin's config function, append a flow while preserving earlier entries.

```ts
return {
  ...config,
  custom: {
    ...config.custom,
    wizardFlows: [
      ...(Array.isArray(config.custom?.wizardFlows) ? config.custom.wizardFlows : []),
      { owner: 'events', flows: { 'check-in': { slots: [{ steps: 'arrival' }] } } },
    ],
  },
}
```
