import { profile } from '../data/profile'
import './Hero.css'

export default function Hero() {
  return (
    <header className="hero" id="top">
      <div className="intro">
        <h1 className="name">Aditya <span>Kulkarni</span></h1>
        <p className="hero-role">Deep learning engineer for medical imaging</p>
        <p className="pitch">
          I build deep learning for medical images and take it all the way to production. Coronary angiograms at
          Medis and Philips, CT at Inner. I just finished my MSc in AI &amp; Engineering Systems at TU Eindhoven.
        </p>
        <div className="row">
          <a className="btn primary" href="#lab">Try my projects</a>
          <a className="btn" href={profile.github}>GitHub</a>
          <a className="btn" href={profile.linkedin}>LinkedIn</a>
        </div>
      </div>
      <figure className="portrait">
        <img src={`${import.meta.env.BASE_URL}me.jpg`} alt="Aditya Kulkarni on the TU Eindhoven campus" width={640} height={800} />
      </figure>
    </header>
  )
}
