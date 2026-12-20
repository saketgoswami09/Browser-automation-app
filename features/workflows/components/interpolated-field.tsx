import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from "react"
import { createRoot, type Root } from "react-dom/client"
import {
  Compartment,
  EditorState,
  Facet,
  StateField,
  Transaction,
} from "@codemirror/state"
import {
  Decoration,
  EditorView,
  WidgetType,
  keymap,
  placeholder,
} from "@codemirror/view"
import {
  defaultKeymap,
  history,
  historyKeymap,
  isolateHistory,
} from "@codemirror/commands"
import type { UpstreamConnection } from "../hooks/use-upstream-connections"
import type { NodeField } from "../nodes/node-registry"
import { ReferenceChip, references } from "./reference-chip"

type Reference = ReturnType<typeof references>[number]

// CodeMirror can reuse a DOM node across equivalent widget instances.
const roots = new WeakMap<HTMLElement, Root>()

class ChipWidget extends WidgetType {
  constructor(readonly item: Reference) {
    super()
  }

  eq(other: ChipWidget) {
    return (
      this.item.from === other.item.from &&
      this.item.to === other.item.to &&
      this.item.connection === other.item.connection
    )
  }

  toDOM(view: EditorView) {
    const host = document.createElement("span")
    const { from, to, connection } = this.item
    const root = createRoot(host)
    roots.set(host, root)
    root.render(
      <ReferenceChip
        connection={connection}
        onRemove={() => {
          view.dispatch({
            changes: { from, to },
            selection: { anchor: from },
            annotations: isolateHistory.of("full"),
          })
          view.focus()
        }}
      />
    )
    return host
  }

  destroy(host: HTMLElement) {
    const root = roots.get(host)
    roots.delete(host)
    queueMicrotask(() => root?.unmount())
  }
}

const sources = Facet.define<UpstreamConnection[], UpstreamConnection[]>({
  combine: (values) => values[0],
})
const sourceConfig = new Compartment()

// Decorations replace the visible text only. The document remains the exact
// string used by persistence, undo, clipboard operations and the run task.
function decorate(state: EditorState) {
  return Decoration.set(
    references(state.doc.toString(), state.facet(sources)).map((item) =>
      Decoration.replace({ widget: new ChipWidget(item) }).range(
        item.from,
        item.to
      )
    )
  )
}

const chips = StateField.define({
  create: decorate,
  update: (previous, tr) =>
    tr.docChanged || tr.reconfigured ? decorate(tr.state) : previous,
  provide: (field) => [
    EditorView.decorations.from(field),
    EditorView.atomicRanges.of((view) => view.state.field(field)),
  ],
})

export type FieldHandle = { insert: (token: string) => void }

export function InterpolatedField({
  ref,
  field,
  value,
  connections,
  onChange,
  onFocus,
}: {
  ref: Ref<FieldHandle>
  field: NodeField
  value: string
  connections: UpstreamConnection[]
  onChange: (value: string) => void
  onFocus: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorView | null>(null)
  const current = useRef({ value, connections, onChange })
  useLayoutEffect(() => {
    current.current = { value, connections, onChange }
  })

  useImperativeHandle(
    ref,
    () => ({
      insert(token) {
        const view = editor.current
        if (!view) return
        view.dispatch({
          ...view.state.replaceSelection(token),
          scrollIntoView: true,
          annotations: isolateHistory.of("full"),
        })
        view.focus()
      },
    }),
    []
  )

  useLayoutEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      doc: current.current.value,
      selection: { anchor: current.current.value.length },
      extensions: [
        sourceConfig.of(sources.of(current.current.connections)),
        chips,
        history(),
        EditorView.contentAttributes.of({
          id: field.key,
          "aria-labelledby": `label-${field.key}`,
          "aria-multiline": String(!!field.multiline),
          "aria-required": String(!!field.required),
        }),
        placeholder(field.placeholder ?? ""),
        field.multiline
          ? EditorView.lineWrapping
          : [
              keymap.of([{ key: "Enter", run: () => true }]),
              EditorState.transactionFilter.of((tr) =>
                tr.newDoc.lines === 1 ? tr : []
              ),
              EditorView.clipboardInputFilter.of((text) =>
                text.replace(/[\r\n]+/g, "")
              ),
            ],
        keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const next = update.state.doc.toString()
            if (next !== current.current.value) current.current.onChange(next)
          }
        }),
        EditorView.theme({
          "&.cm-focused": { outline: "none" },
          ".cm-scroller": { fontFamily: "inherit", lineHeight: "1.5" },
          ".cm-content": {
            padding: "5px 0",
            minHeight: field.multiline ? "5rem" : "2.25rem",
            caretColor: "currentColor",
          },
          ".cm-line": { padding: "0 9px" },
          ".cm-placeholder": { color: "var(--muted-foreground)" },
        }),
      ],
    })
    editor.current = view
    return () => {
      editor.current = null
      view.destroy()
    }
  }, [field])

  useLayoutEffect(() => {
    const view = editor.current!
    if (view.state.facet(sources) !== connections) {
      view.dispatch({
        effects: sourceConfig.reconfigure(sources.of(connections)),
      })
    }
    if (view.state.doc.toString() !== value) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
        annotations: Transaction.addToHistory.of(false),
      })
    }
  }, [connections, value])

  return (
    <div
      ref={host}
      onFocus={onFocus}
      className="min-w-0 overflow-hidden rounded-md border border-input text-sm shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30"
    />
  )
}
