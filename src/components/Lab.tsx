import StentPlanner from '../demos/StentPlanner'
import DriftMonitor from '../demos/DriftMonitor'
import BatteryDefects from '../demos/BatteryDefects'
import NutritionSearch from '../demos/NutritionSearch'
import SkinResults from '../demos/SkinResults'
import Registration from '../demos/Registration'
import PokerDemo from '../demos/PokerDemo'
import MushroomDemo from '../demos/MushroomDemo'
import './Lab.css'

const DEMOS = [
  { id: 'stent', label: 'Stent planner', C: StentPlanner },
  { id: 'reg', label: '2D/3D registration', C: Registration },
  { id: 'battery', label: 'Battery defects', C: BatteryDefects },
  { id: 'drift', label: 'Drift monitor', C: DriftMonitor },
  { id: 'rag', label: 'Nutrition RAG', C: NutritionSearch },
  { id: 'skin', label: 'Skin classifier', C: SkinResults },
  { id: 'poker', label: 'Poker bot', C: PokerDemo },
  { id: 'mushroom', label: 'Mushroom check', C: MushroomDemo },
]

export default function Lab({ active, setActive }: { active: string; setActive: (id: string) => void }) {
  const Demo = DEMOS.find(d => d.id === active)?.C ?? StentPlanner
  return (
    <section className="section dark lab" id="lab">
      <div className="wrap">
        <div className="head">
          <h2 data-node>The lab</h2>
          <p className="lede">The reading room. These are my projects running in your browser on real data. Real angiograms, real chest X-ray results, real battery CT from Inner, my trained skin model, the registration loop from my Philips project, a poker bot that reads its cards, and a mushroom classifier. Go ahead and break them.</p>
        </div>
        <div className="tabs" role="tablist">
          {DEMOS.map(d => (
            <button key={d.id} role="tab" aria-selected={active === d.id} onClick={() => setActive(d.id)}>{d.label}</button>
          ))}
        </div>
        <Demo key={active} />
      </div>
    </section>
  )
}
