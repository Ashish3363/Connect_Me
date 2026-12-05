// Map of nearby rooms: "You" in the center (0 m), evenly spaced distance rings
// at 250 m / 500 m / 750 m / 1 km, and each room as a round floating bubble
// placed by its real distance.

const MAX_DISTANCE_M = 1000
const RINGS = [
  { m: 250, label: '250 m' },
  { m: 500, label: '500 m' },
  { m: 750, label: '750 m' },
  { m: 1000, label: '1 km' },
]

// All sizes below are in % of the map width (the map is square).
// Nearest rooms sit at MIN_RADIUS so they never cover the "You" marker.
const MIN_RADIUS = 14
// Farthest rooms sit at MAX_RADIUS. It leaves room for half a bubble, so
// bubbles at 1 km stay fully inside the map instead of being cut off.
const MAX_RADIUS = 40
// Bubble width is about 15% of the map on desktop and up to ~18% on phones.
// Two bubble centres closer than this would overlap.
const MIN_GAP = 19
const ANGLE_STEP = 10
const ANGLE_TRIES = 360 / ANGLE_STEP
// When a ring is full, move the bubble outward by this much and try again.
const RADIUS_STEP = 2

// Distance in metres -> radius in %. Linear from the centre (0 m) to
// MAX_RADIUS (1 km), so every 250 m ring has the same spacing.
function ringRadius(distanceM) {
  const d = Math.min(Math.max(distanceM || 0, 0), MAX_DISTANCE_M)
  return (d / MAX_DISTANCE_M) * MAX_RADIUS
}

// Same scale as the rings, but very close rooms are pushed out to MIN_RADIUS
// so their bubble never covers the "You" marker.
function radiusFor(distanceM) {
  return Math.max(MIN_RADIUS, ringRadius(distanceM))
}

function hashOf(str) {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

function toXY(radius, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180
  return { x: 50 + radius * Math.cos(rad), y: 50 + radius * Math.sin(rad) }
}

// Distance from p to the nearest bubble already placed.
function nearestGap(p, placed) {
  let min = Infinity
  for (const q of placed) min = Math.min(min, Math.hypot(p.x - q.x, p.y - q.y))
  return min
}

// Find a spot that does not overlap any placed bubble. Try every angle on the
// room's own ring first; if that ring is full, step outward and try again.
// If the map is completely full, use the spot with the most free space.
function findSpot(radius, startAngle, placed) {
  let best = null
  let bestGap = -1
  for (let r = radius; r <= MAX_RADIUS; r += RADIUS_STEP) {
    for (let t = 0; t < ANGLE_TRIES; t++) {
      const pos = toXY(r, startAngle + t * ANGLE_STEP)
      const gap = nearestGap(pos, placed)
      if (gap >= MIN_GAP) return pos
      if (gap > bestGap) {
        bestGap = gap
        best = pos
      }
    }
  }
  return best
}

// Spread rooms evenly around the centre, then move any bubble that would
// overlap one already placed. Angles come from room ids, so a room keeps the
// same spot between refreshes. Nearest rooms are placed first so they keep
// the spots closest to their real distance.
function layoutRooms(rooms) {
  const total = rooms.length
  const offset = total ? hashOf(rooms.map((r) => r.id).join('|')) % 360 : 0
  const order = rooms
    .map((room, i) => ({ room, i }))
    .sort((a, b) => (a.room.distanceM || 0) - (b.room.distanceM || 0))
  const placed = []
  const spots = new Array(total)

  for (const { room, i } of order) {
    const jitter = (hashOf(String(room.id)) % 20) - 10
    const angle = offset + i * (360 / Math.max(1, total)) + jitter
    const pos = findSpot(radiusFor(room.distanceM), angle, placed)
    placed.push(pos)
    spots[i] = { room, left: `${pos.x}%`, top: `${pos.y}%` }
  }

  return spots
}

function roomDisplayName(room, index) {
  if (!room.name || room.name.trim().toLowerCase() === 'local area') {
    return `Room ${index + 1}`
  }
  return room.name
}

function formatDistance(m) {
  if (!m || m <= 0) return 'Nearby'
  // Number() drops a trailing ".0", so 1000 m shows as "1 km".
  return m >= 1000 ? `${Number((m / 1000).toFixed(1))} km` : `${m} m`
}

export default function RoomMap({ rooms, onSelectRoom }) {
  const layout = layoutRooms(rooms)

  return (
    <div className="room-map">
      {RINGS.map((ring) => {
        const size = `${ringRadius(ring.m) * 2}%`
        return (
          <div key={ring.m} className="room-map-ring" style={{ width: size, height: size }}>
            <span className="room-map-ring-label">{ring.label}</span>
          </div>
        )
      })}

      <div className="room-map-you">
        <span className="room-map-you-dot" />
        <span className="room-map-you-label">You</span>
      </div>

      {layout.map(({ room, left, top }, i) => {
        const name = roomDisplayName(room, i)
        const dist = formatDistance(room.distanceM)
        return (
          <button
            key={room.id}
            type="button"
            className="room-map-bubble"
            style={{
              left,
              top,
              animationDelay: `${i * 80}ms, ${(i % 5) * -0.7}s`,
            }}
            onClick={() => onSelectRoom(room.id)}
            aria-label={`Join ${name}, ${dist} away`}
          >
            <span className="room-map-bubble-name">{name}</span>
            <span className="room-map-bubble-dist">{dist}</span>
          </button>
        )
      })}
    </div>
  )
}
