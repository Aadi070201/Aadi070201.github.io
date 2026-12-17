import { profile } from '../data/profile'
import EmailButton from './EmailButton'
import './About.css'

const languages: [string, string, number][] = [
  ['English', 'C2', 1], ['Hindi', 'native', 1], ['Marathi', 'native', 1], ['French', 'A2', 0.33], ['Dutch', 'A1, working on it', 0.17],
]

export default function About() {
  return (
    <>
      <section className="section about" id="about">
        <div className="wrap about-grid">
          <div>
            <h2 data-node>A bit about me</h2>
            <p>I studied Electronics and Telecom at K. J. Somaiya in Mumbai and did my first computer vision work at Capgemini, training YOLOv3 for object detection. After a year in application support and project management at Ventura, I moved to the Netherlands for my master's at TU Eindhoven.</p>
            <p>Since then most of my time has gone into medical imaging. I registered CT to X-ray at Philips, built and owned a production model for angiography at Medis, and found defects in battery CT at Inner. I like the whole path. Understand the clinical problem, build the model, then make it fast, tested and deployed.</p>
            <p>Outside work you will find me on a badminton court.</p>
          </div>
          <div className="langs">
            <h3>Languages</h3>
            {languages.map(([l, v, p]) => (
              <div key={l} className="lang">
                <span>{l}</span>
                <i><s style={{ width: `${p * 100}%` }} /></i>
                <b>{v}</b>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section dark contact" id="contact">
        <div className="wrap">
          <h2 data-node>Let's talk</h2>
          <p className="lede">I'm looking for roles in deep learning, medical imaging and MLOps in the Netherlands. I can start right away on my orientation year permit, no sponsorship needed.</p>
          <a className="mail" href={`mailto:${profile.email}`}>{profile.email}</a>
          <dl className="phones">
            <div><dt>Phone</dt><dd><a href={`tel:${profile.phone.tel}`}>{profile.phone.show}</a></dd></div>
            <div><dt>WhatsApp</dt><dd><a href={profile.whatsapp.link} target="_blank" rel="noopener">{profile.whatsapp.show}</a></dd></div>
          </dl>
          <div className="row">
            <EmailButton label="Email me" primary />
            <a className="btn" href={profile.linkedin}>LinkedIn</a>
            <a className="btn" href={profile.github}>GitHub</a>
          </div>
        </div>
        <footer className="footer">
          <span>Eindhoven, the Netherlands</span>
          <span>Aditya Kulkarni</span>
        </footer>
      </section>
    </>
  )
}
