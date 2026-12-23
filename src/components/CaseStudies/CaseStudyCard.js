import React from "react";
import { Link } from "gatsby";
import { SplitReveal } from "../motion/primitives";
import ScrubsMock from "../Home/ScrubsMock";
import { CaseStudyCardShell, Eyebrow, TagList } from "../../styles/caseStudiesStyle";

// The one number that sums each study up, taken from its own results.
const HEADLINE = {
  "scrubs-copilot": ["~80%", "less clinician documentation time"],
  "jefferson-fisher": ["$700K", "in sales in under 48 hours"],
  "ask-kindred": ["~200", "daily users across three customer companies"],
  "raredays-ai-platform": ["<5s", "to first token, at 99.99% availability"],
  wrangle: ["1,000+", "tests, 46 migrations, 3 deploy pipelines"],
  "rag-portfolio-assistant": ["97%", "right passage in the top 8 on questions it was never tuned on"],
  "pdf-to-audiobook": ["NLP \u2192 TTS", "resumable pipeline for whole books"]
};

// Real screens where there are some (Scrubs mock, Wrangle app captures); everywhere else the study's own system flow, drawn as a diagram.
const Visual = ({ study }) => {
  if (study.slug === "scrubs-copilot") return <div className="vis mock"><ScrubsMock /></div>;
  if (study.demo && study.demo.stills) {
    return (
      <div className="vis phones">
        {study.demo.stills.map((s, i) => <img key={s.src} src={s.src} alt={s.caption} loading="lazy" width="384" height="784" style={{ "--i": i }} />)}
      </div>
    );
  }
  return (
    <div className="vis flow" aria-hidden="true">
      {study.flow.map((step, i) => (
        <React.Fragment key={step}>
          <span className="node" style={{ "--i": i }}><em>{String(i + 1)}</em>{step}</span>
          {i < study.flow.length - 1 && <span className="wire" style={{ "--i": i }} />}
        </React.Fragment>
      ))}
    </div>
  );
};

const CaseStudyCard = ({ study }) => {
  const [value, label] = HEADLINE[study.slug] || [study.keyResult, ""];
  return (
    <CaseStudyCardShell as={Link} to={`/case-studies/${study.slug}/`} aria-label={`${study.title} case study`} data-spot>
      <Visual study={study} />
      <div className="info">
        <div className="text">
          <Eyebrow>{study.label}</Eyebrow>
          <SplitReveal as="h2" text={study.title} chars />
          <p className="sum">{study.summary}</p>
        </div>
        <div className="facts">
          <strong>{value}</strong>
          <span>{label}</span>
          <TagList aria-label={`${study.title} technologies`}>
            {study.technologies.slice(0, 4).map((t) => <li key={t}>{t}</li>)}
          </TagList>
          <span className="go">Read the case study <i aria-hidden="true">→</i></span>
        </div>
      </div>
    </CaseStudyCardShell>
  );
};

export default CaseStudyCard;
