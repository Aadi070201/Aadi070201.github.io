import { education, jobs } from '../data/profile'
import './Experience.css'

export default function Experience() {
  return (
    <section className="section" id="experience">
      <div className="wrap">
        <div className="head"><h2 data-node>Where I've worked</h2></div>
        <div className="tl">
          {jobs.map(j => (
            <article key={j.org} className="job">
              <time>{j.when}</time>
              <div className="what">
                <h3>{j.org}</h3>
                <p className="role">{j.role}</p>
                <p>{j.text}</p>
                <p className="tags">{j.tags.join(', ')}</p>
              </div>
            </article>
          ))}
        </div>
        <h3 className="edu-title">Education</h3>
        <div className="tl">
          {education.map(e => (
            <article key={e.org} className="job">
              <time>{e.when}</time>
              <div className="what">
                <h3>{e.what}</h3>
                <p className="role">{e.org}</p>
                <p>{e.note}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
