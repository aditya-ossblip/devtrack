import { useEffect, useState } from 'react'

import { onSocketReady } from '../api/socket.js'

/**
 * Who has this project open right now, as a Set of user ids (the online dots).
 * The server sends 'presence' whenever someone joins, leaves or drops off;
 * 'presence_get' asks for the current list in case this listener attached
 * after the join already happened. Without a socket the set stays empty and
 * the dots just don't show.
 */
export function usePresence(projectId) {
  const [online, setOnline] = useState(() => new Set())

  useEffect(() => {
    setOnline(new Set())
    if (!projectId) return undefined

    return onSocketReady((socket) => {
      const onPresence = (payload) => {
        if (Number(payload?.projectId) === Number(projectId)) setOnline(new Set(payload.userIds || []))
      }
      const onDown = () => setOnline(new Set())
      socket.on('presence', onPresence)
      socket.on('disconnect', onDown)
      socket.emit('presence_get', { projectId })
      return () => {
        socket.off('presence', onPresence)
        socket.off('disconnect', onDown)
      }
    })
  }, [projectId])

  return online
}
