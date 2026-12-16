import { useState } from 'react'

import { TypeMark } from './issueMeta.jsx'

// How many open story points one person can carry before their bar turns red.
const LOAD_LIMIT = 10

function tone(col) {
  if (col.category === 'done') return 'col-done'
  if (col.category === 'todo') return 'col-todo'
  return /review/i.test(col.name) ? 'col-review' : 'col-progress'
}

/**
 * Crew view: the same issues as the board, laid out with one row per person
 * and one column per state. Dragging a card to another row reassigns it (and
 * to another column moves it), through the same save path as the board.
 */
export default function CrewView({ columns, members, online, userId, freshIds, onMove, onOpen }) {
  const [dragId, setDragId] = useState(null)
  const [target, setTarget] = useState(null) // "memberId:stateId"

  const rows = [
    ...members.map((m) => ({ id: m.id, name: m.name, initials: m.initials, role: m.projectRole })),
    { id: null, name: 'Unassigned', initials: '–', role: null },
  ]
  const issuesFor = (personId, col) => col.issues.filter((issue) => (issue.assigneeId ?? null) === personId)
  const openPoints = (personId) =>
    columns
      .filter((col) => col.category !== 'done')
      .flatMap((col) => issuesFor(personId, col))
      .reduce((sum, issue) => sum + (issue.storyPoints || 0), 0)

  function drop(e, personId, stateId) {
    e.preventDefault()
    const carried = Number(e.dataTransfer.getData('text/plain'))
    const issueId = Number.isFinite(carried) && carried > 0 ? carried : dragId
    if (issueId) onMove(issueId, stateId, personId)
    setDragId(null)
    setTarget(null)
    document.body.classList.remove('is-dragging')
  }

  return (
    <div className="crew" style={{ gridTemplateColumns: `minmax(190px, 1.15fr) repeat(${columns.length}, minmax(150px, 1fr))` }}>
      <div className="crew-hcell">Person</div>
      {columns.map((col) => (
        <div key={col.id} className={`crew-hcell ${tone(col)}`}>
          {col.name}
        </div>
      ))}

      {rows.map((person) => {
        const load = person.id == null ? 0 : openPoints(person.id)
        const isOn = person.id != null && online?.has(person.id)
        return (
          <div key={person.id ?? 'none'} style={{ display: 'contents' }}>
            <div className={`crew-person${person.id == null ? ' crew-person--none' : ''}${person.id === userId ? ' is-me' : ''}`}>
              <div className="avatar avatar-sm">
                {person.initials}
                {online && person.id != null && <span className={`presence${isOn ? ' is-on' : ''}`} aria-hidden="true" />}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="crew-name">
                  {person.name}
                  {person.id === userId && <span className="crew-you">you</span>}
                </div>
                {person.id != null && (
                  <div className={`crew-seen${isOn ? ' is-on' : ''}`}>
                    {isOn ? 'On the board' : 'Away'}
                    {person.role ? ` · ${person.role}` : ''}
                  </div>
                )}
              </div>
              {person.id != null && (
                <div className={`crew-load${load > LOAD_LIMIT ? ' is-heavy' : ''}`}>
                  <div className="crew-load-bar">
                    <span style={{ width: `${Math.min(100, (load / LOAD_LIMIT) * 100)}%` }} />
                  </div>
                  <span className="crew-load-text">
                    {load} of {LOAD_LIMIT} open points
                  </span>
                </div>
              )}
            </div>

            {columns.map((col) => {
              const key = `${person.id ?? 'none'}:${col.id}`
              const cards = issuesFor(person.id, col)
              return (
                <div
                  key={key}
                  className={`crew-cell${target === key ? ' is-drop-target' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.dataTransfer.dropEffect = 'move'
                    if (target !== key) setTarget(key)
                  }}
                  onDragLeave={() => setTarget((t) => (t === key ? null : t))}
                  onDrop={(e) => drop(e, person.id, col.id)}
                >
                  {cards.map((issue) => (
                    <div
                      key={issue.id}
                      className={`crew-card p-${issue.priority || 'medium'}${issue.assigneeId === userId ? ' is-mine' : ''}${dragId === issue.id ? ' is-dragging' : ''}${freshIds?.has(issue.id) ? ' is-fresh' : ''}`}
                      draggable
                      role="button"
                      tabIndex={0}
                      onDragStart={(e) => {
                        setDragId(issue.id)
                        e.dataTransfer.effectAllowed = 'move'
                        e.dataTransfer.setData('text/plain', String(issue.id))
                        document.body.classList.add('is-dragging')
                      }}
                      onDragEnd={() => {
                        setDragId(null)
                        setTarget(null)
                        document.body.classList.remove('is-dragging')
                      }}
                      onClick={() => onOpen(issue)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onOpen(issue)
                      }}
                    >
                      <div className="crew-card-top">
                        <TypeMark type={issue.type} />
                        <span className="issue-key">{issue.key}</span>
                        {issue.overdue && <span className="flag-overdue">Overdue</span>}
                        {issue.storyPoints != null && <span className="points-pill">{issue.storyPoints}</span>}
                      </div>
                      <div className="crew-card-title">{issue.title}</div>
                    </div>
                  ))}
                  <div className="crew-drop">Drop here</div>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
