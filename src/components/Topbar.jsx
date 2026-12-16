import React from 'react'

export default function Topbar({ title, subtitle, members = [], online, children }) {
  const onlineCount = online ? members.filter((m) => online.has(m.id)).length : 0
  return (
    <header className="topbar">
      <div className="topbar-heading">
        <h1 className="topbar-title">{title}</h1>
        {subtitle && <div className="topbar-subtitle">{subtitle}</div>}
      </div>

      <div className="topbar-right">
        {children}
        {online && onlineCount > 0 && (
          <span className="presence-count" title="People with this project open right now">
            <i className="presence-pip" aria-hidden="true" />
            {onlineCount} here now
          </span>
        )}
        {members.length > 0 && (
          <div className="avatar-group">
            {members.slice(0, 4).map((member) => (
              <div
                className="avatar avatar-sm"
                key={member.id}
                title={online?.has(member.id) ? `${member.name} · online` : member.name}
              >
                {member.initials}
                {online && <span className={`presence${online.has(member.id) ? ' is-on' : ''}`} aria-hidden="true" />}
              </div>
            ))}
            {members.length > 4 && (
              <div className="avatar avatar-sm avatar-empty" title={`${members.length} members`}>
                +{members.length - 4}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
