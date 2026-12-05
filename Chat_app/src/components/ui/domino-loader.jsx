// From Uiverse.io by satyamchaudharydev - https://uiverse.io/satyamchaudharydev/splendid-husky-54
// MIT License, Copyright (c) satyamchaudharydev (satyam)
import './domino-loader.css'

export default function DominoLoader({ label = 'Loading' }) {
  return (
    <div className="domino-loader-wrap" role="status" aria-label={label}>
      <div className="domino-loader">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
    </div>
  )
}
