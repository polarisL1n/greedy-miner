import { ores } from '../../game/core/catalog.js'
import { contract } from '../../game/core/economy.js'

export function Icon({ kind }) {
  return <canvas className="icon" aria-hidden="true" width="24" height="24" data-icon={kind} />
}

export function Button({ act, primary = false, className = '', ...props }) {
  return (
    <button
      type="button"
      data-act={act}
      className={(primary ? 'primary ' : '') + className}
      {...props}
    />
  )
}

export function Row({ children, right }) {
  return (
    <div className="row">
      <div>{children}</div>
      {right}
    </div>
  )
}

export function Line({ children }) {
  return <div className="line">{children}</div>
}

export function Order({ s }) {
  const job = contract(s)
  if (!job) return <>找回第一枚灯芯，开启矿石委托</>
  const amount = s.run ? s.run.bag[job.ore] + '/' : '× '
  return (
    <>
      委托　
      <span className="pennant" /> {ores[job.ore][0]} {amount}
      {job.amount}　撤离 <strong>+{job.extra} 金</strong>
    </>
  )
}
