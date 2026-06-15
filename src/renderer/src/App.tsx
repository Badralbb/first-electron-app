import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { Check, ListTodo, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'

type Todo = {
  name: string
  id: string
  createdAt: string
}

type TodoRow = {
  id: string
  name: string
  createdAt?: string
  created_at?: string
}

function normalizeTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.createdAt ?? row.created_at ?? ''
  }
}

function formatDate(value: string): string {
  if (!value) return 'Just now'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Just now'

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(date)
}

function App(): React.JSX.Element {
  const [name, setName] = useState('')
  const [editing, setEditing] = useState({ id: '', value: '' })
  const [confirmDeleteId, setConfirmDeleteId] = useState('')
  const [data, setData] = useState<Todo[]>([])

  const insertTodo = async (): Promise<void> => {
    const trimmed = name.trim()
    if (!trimmed) return

    await window.electron.ipcRenderer.invoke('create-list', trimmed)
    setName('')
    getData()
  }

  const getData = (): void => {
    window.electron.ipcRenderer
      .invoke('get-list')
      .then((res) => {
        const items = Array.isArray(res?.data) ? res.data : []
        setData(items.map((row: TodoRow) => normalizeTodo(row)))
      })
      .catch(() => setData([]))
  }

  useEffect(() => {
    getData()
  }, [])

  const startEdit = (todo: Todo): void => {
    setConfirmDeleteId('')
    setEditing({ id: todo.id, value: todo.name })
  }

  const cancelEdit = (): void => {
    setEditing({ id: '', value: '' })
  }

  const submitEditValue = async (): Promise<void> => {
    const trimmed = editing.value.trim()
    if (!trimmed) return

    await window.electron.ipcRenderer.invoke('edit-list', { id: editing.id, name: trimmed })
    setEditing({ id: '', value: '' })
    getData()
  }

  const deleteList = async (id: string): Promise<void> => {
    await window.electron.ipcRenderer.invoke('delete-list', id)
    setConfirmDeleteId('')
    getData()
  }

  const remaining = data.length

  return (
    <div className="min-h-screen bg-linear-to-b from-muted/40 to-background">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col px-4 py-10 sm:py-14">
        <header className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border bg-card shadow-sm">
            <ListTodo className="size-6 text-primary" strokeWidth={1.75} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Todo List</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {remaining === 0
              ? 'Nothing on your list yet'
              : `${remaining} ${remaining === 1 ? 'task' : 'tasks'} to keep track of`}
          </p>
        </header>

        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <form
            className="flex gap-2 border-b bg-muted/25 p-4"
            onSubmit={(e) => {
              e.preventDefault()
              void insertTodo()
            }}
          >
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              type="text"
              placeholder="What do you need to do?"
              className="h-10 flex-1 bg-background"
            />
            <Button type="submit" disabled={!name.trim()} className="h-10 px-4">
              <Plus data-icon="inline-start" />
              Add
            </Button>
          </form>

          {data.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <div className="flex size-14 items-center justify-center rounded-full bg-muted">
                <ListTodo className="size-7 text-muted-foreground" strokeWidth={1.5} />
              </div>
              <div className="space-y-1">
                <p className="font-medium">Your list is empty</p>
                <p className="text-sm text-muted-foreground">
                  Add your first task above to get started.
                </p>
              </div>
            </div>
          ) : (
            <ul className="divide-y">
              {data.map((todo) => {
                const isEditing = editing.id === todo.id
                const isConfirmingDelete = confirmDeleteId === todo.id

                return (
                  <li
                    key={todo.id}
                    className={cn(
                      'group px-4 py-3.5 transition-colors',
                      isEditing && 'bg-muted/30'
                    )}
                  >
                    {isEditing ? (
                      <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault()
                          void submitEditValue()
                        }}
                      >
                        <Input
                          autoFocus
                          className="h-9 flex-1"
                          value={editing.value}
                          onChange={(e) =>
                            setEditing((prev) => ({ ...prev, value: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') cancelEdit()
                          }}
                        />
                        <Button
                          type="submit"
                          size="icon-sm"
                          disabled={!editing.value.trim()}
                          aria-label="Save"
                        >
                          <Check />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          onClick={cancelEdit}
                          aria-label="Cancel"
                        >
                          <X />
                        </Button>
                      </form>
                    ) : (
                      <div className="flex items-start gap-3">
                        <div className="mt-1.5 size-2 shrink-0 rounded-full bg-primary/80" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium leading-snug">{todo.name}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {formatDate(todo.createdAt)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                          {isConfirmingDelete ? (
                            <>
                              <Button
                                size="xs"
                                variant="destructive"
                                onClick={() => void deleteList(todo.id)}
                              >
                                Delete
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => setConfirmDeleteId('')}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                onClick={() => startEdit(todo)}
                                aria-label="Edit task"
                              >
                                <Pencil />
                              </Button>
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                className="text-destructive hover:text-destructive"
                                onClick={() => {
                                  setEditing({ id: '', value: '' })
                                  setConfirmDeleteId(todo.id)
                                }}
                                aria-label="Delete task"
                              >
                                <Trash2 />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {data.length > 0 && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Hover a task to edit or delete
          </p>
        )}
      </div>
    </div>
  )
}

export default App
