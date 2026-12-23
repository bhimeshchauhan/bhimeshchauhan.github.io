import React, { useEffect, useState } from 'react'
import { Link } from 'gatsby'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, useVelocity } from 'framer-motion'
import './blogPanel.css'
import { allPosts } from '../../utils/blogPosts'

// The blog index. Giant title rows; hovering one dims the rest and its cover image trails the cursor, tilting with your movement.
const TOPICS = [
    { key: 'all', label: 'Everything' },
    { key: 'ai', label: 'AI & systems', ids: [2, 3, 10, 11, 12, 13, 14, 15] },
    { key: 'eng', label: 'Engineering & leadership', ids: [1, 9] },
    { key: 'life', label: 'Life & craft', ids: [4, 5, 6, 7, 8, 16] }
]
const topicOf = (id) => (TOPICS.find((t) => t.ids && t.ids.includes(id)) || TOPICS[0])
const EASE = [0.22, 1, 0.36, 1]

const Follower = ({ post, x, y }) => {
    const sx = useSpring(x, { stiffness: 220, damping: 26, mass: 0.6 })
    const sy = useSpring(y, { stiffness: 220, damping: 26, mass: 0.6 })
    const tilt = useTransform(useVelocity(sx), (v) => Math.max(-14, Math.min(14, v * 0.012)))
    const rotate = useSpring(tilt, { stiffness: 160, damping: 18 })
    if (typeof document === 'undefined') return null
    return createPortal(
        <AnimatePresence>
            {post && (
                <motion.div key={post.id} className="follow" style={{ x: sx, y: sy, rotate }} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.3, ease: EASE }} aria-hidden="true">
                    <img src={post.panelImageUrl.replace('w=400', 'w=640')} alt="" />
                    <span>{post.dated.split(' - ')[0]}</span>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    )
}

export const BlogPanel = () => {
    const [topic, setTopic] = useState('all')
    const [hover, setHover] = useState(null)
    const [fine, setFine] = useState(false)
    const x = useMotionValue(-600), y = useMotionValue(-600)
    useEffect(() => {
        setFine(window.matchMedia('(hover: hover) and (pointer: fine)').matches)
        const move = (e) => { x.set(e.clientX + 40); y.set(e.clientY - 150) }
        window.addEventListener('pointermove', move, { passive: true })
        return () => window.removeEventListener('pointermove', move)
    }, [x, y])

    const shown = allPosts.filter((p) => topic === 'all' || topicOf(p.id).key === topic)
    const years = [...new Set(shown.map((p) => (p.iso || '').slice(0, 4)))]
    const count = (t) => (t.key === 'all' ? allPosts.length : t.ids.length)

    return (
        <div className="blog-index">
            <div className="topics" role="tablist" aria-label="Filter posts by topic">
                {TOPICS.map((t) => (
                    <button key={t.key} type="button" role="tab" aria-selected={topic === t.key} className={topic === t.key ? 'on' : ''} onClick={() => setTopic(t.key)}>
                        {t.label}<sup>{count(t)}</sup>
                    </button>
                ))}
            </div>
            <div className="bi-list" onMouseLeave={() => setHover(null)}>
                {years.map((yr) => (
                    <section key={yr} className="bi-year">
                        <span className="bi-yr" aria-hidden="true">{yr}</span>
                        <ul>
                            <AnimatePresence initial={false}>
                                {shown.filter((p) => (p.iso || '').startsWith(yr)).map((p, i) => (
                                    <motion.li key={p.id} id={`post-${p.id}`} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.6, ease: EASE, delay: Math.min(i, 6) * 0.04 }}>
                                        <Link to={p.path} className="bi-row" onMouseEnter={() => fine && setHover(p)} onFocus={() => setHover(p)} onBlur={() => setHover(null)}>
                                            <time dateTime={p.iso || undefined}>{p.dated.split(' - ')[0].replace(/^(\d+)\w\w /, '$1 ')}</time>
                                            <h2>{p.title}</h2>
                                            <span className="bi-tag">{topicOf(p.id).label}</span>
                                            <i className="bi-go" aria-hidden="true">↗</i>
                                            <img className="bi-thumb" src={p.panelImageUrl} alt="" width="96" height="96" loading="lazy" decoding="async" />
                                        </Link>
                                    </motion.li>
                                ))}
                            </AnimatePresence>
                        </ul>
                    </section>
                ))}
            </div>
            <Follower post={fine ? hover : null} x={x} y={y} />
        </div>
    )
}
