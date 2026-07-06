interface Props {
  data: number[]
}

export function ForecastChart({ data }: Props) {
  const max = Math.max(...data, 1)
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
            <span className="forecast-hour">{hour}</span>
          </div>
        )
      })}
    </div>
  )
}
