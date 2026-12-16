import { useState } from 'react'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Projects from './components/Projects'
import Lab from './components/Lab'
import Skills from './components/Skills'
import GitHub from './components/GitHub'
import Experience from './components/Experience'
import About from './components/About'
import Vessel from './components/Vessel'
import { useScrollFx } from './lib/fx'

export default function App() {
  const [demo, setDemo] = useState('stent')
  useScrollFx()
  const tryDemo = (id: string) => {
    setDemo(id)
    document.getElementById('lab')?.scrollIntoView()
  }
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Projects onTry={tryDemo} />
        <Lab active={demo} setActive={setDemo} />
        <Skills />
        <GitHub />
        <Experience />
        <About />
        <Vessel />
      </main>
    </>
  )
}
