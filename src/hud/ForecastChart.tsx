interface Props {
  data: number[]
  /** Today's actual live wait, overlaid on the current-hour bar so "typical" vs "right now" both read at a glance. */
  liveValue?: number
}

export function ForecastChart({ data, liveValue }: Props) {
  const max = Math.max(...data, liveValue ?? 0, 1)
  const minIdx = data.indexOf(Math.min(...data))
  const now = new Date()

  return (
    <div className="forecast-chart">
      {data.map((v, i) => {
        const hour = (now.getHours() + i) % 24
        return (
          <div key={i} className="forecast-bar-col" title={`${hour}:00 — ${v} min`}>
            <div
              className={`forecast-bar ${i === minIdx ? 'forecast-bar-best' : ''}`}
              style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
            />
            {i === 0 && liveValue != null && (
              <div
                className="forecast-live-marker"
                style={{ bottom: `${Math.max(2, (liveValue / max) * 100)}%` }}
                title={`Live now: ${liveValue} min`}
              />
            )}
            <span className="forecast-hour">{hour}</span>
          </div>
        )
      })}
    </div>
  )
}
