import React, { useState } from "react";
import { Link } from "gatsby";
import { motion, useScroll, useSpring } from "framer-motion";
import Layout from "../components/layout";
import { BlogWriteUp } from "../components/blog/blogWriteUp";
import { allPosts } from "../utils/blogPosts";
import { personId } from "../data/Seo";

const SITE = "https://bhimeshchauhan.com";
const TOPICS = { ai: [2, 3, 10, 11, 12, 13, 14, 15], eng: [1, 9], life: [4, 5, 6, 7, 8, 16] };
const topicLabel = (id) => (TOPICS.ai.includes(id) ? "AI & systems" : TOPICS.eng.includes(id) ? "Engineering & leadership" : "Life & craft");

// Rough reading time from the post's own text.
const words = (p) => JSON.stringify(p.description).replace(/\[|\]|"|,|'(normal|code|strong|em|p|h3|h4)'/g, " ").split(/\s+/).filter(Boolean).length;

const Progress = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28 });
  return <motion.div aria-hidden="true" className="post-progress" style={{ scaleX }} />;
};

const BlogPostTemplate = ({ pageContext }) => {
  const [copied, setCopied] = useState(false);
  const i = allPosts.findIndex((p) => p.id === pageContext.id);
  const post = allPosts[i];
  if (!post) return null;
  const newer = allPosts[i - 1], older = allPosts[i + 1];
  const url = `${SITE}${post.path}`;
  const mins = Math.max(1, Math.round(words(post) / 210));
  const when = post.dated.split(" - ")[0].replace(/^(\d+)\w\w /, "$1 ");
  const cover = post.panelImageUrl.replace("w=400", "w=1400");
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.tagLine,
    datePublished: post.iso || undefined,
    dateModified: post.iso || undefined,
    mainEntityOfPage: url,
    image: `${SITE}/og-card.jpg`,
    author: { "@id": personId, "@type": "Person", name: "Bhimesh Chauhan", url: `${SITE}/` },
    publisher: { "@id": personId },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog/` },
        { "@type": "ListItem", position: 3, name: post.title, item: url }
      ]
    }
  };
  const copy = () => { try { navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }); } catch (e) { /* clipboard blocked: the address bar still has the link */ } };
  return (
    <Layout seo={{ title: post.title, description: post.tagLine, pathname: post.path, type: "article", image: "/og-card.jpg", imageAlt: post.title, structuredData }}>
      <Progress />
      <article className="post-page">
        <Link to="/blog/" className="pp-back">← All posts</Link>
        <header className="pp-head">
          <div className="pp-meta">
            <span className="pp-topic">{topicLabel(post.id)}</span>
            <time dateTime={post.iso || undefined}>{when}</time>
            <span>{mins} min read</span>
          </div>
          <h1>{post.title}</h1>
          <p className="pp-lede">{post.tagLine}</p>
          <div className="pp-by">
            <img src="/me-avatar.webp" alt="" width="44" height="44" />
            <span><strong>Bhimesh Chauhan</strong><small>Lead AI platform engineer · Canada</small></span>
          </div>
        </header>
        <img className="pp-cover" src={cover} alt="" width="1400" height="620" />
        <div className="pp-body">
          <BlogWriteUp article={post} bare />
        </div>
        <footer className="pp-foot">
          <p>Enjoyed this? Pass it on.</p>
          <div>
            <button type="button" onClick={copy}>{copied ? "Link copied" : "Copy link"}</button>
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Share on LinkedIn ↗</a>
          </div>
        </footer>
        <nav aria-label="More posts" className="post-adjacent">
          {newer ? <Link to={newer.path}><small>← Newer</small><strong>{newer.title}</strong></Link> : <span />}
          {older ? <Link className="older" to={older.path}><small>Older →</small><strong>{older.title}</strong></Link> : <span />}
        </nav>
      </article>
    </Layout>
  );
};

export default BlogPostTemplate;
