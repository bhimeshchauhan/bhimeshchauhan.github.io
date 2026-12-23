import React, { useEffect } from 'react'
import { navigate } from 'gatsby'
import { blogSchema } from '../utils/schema'
import { allPosts, postPath } from '../utils/blogPosts'
import { BlogWrapper, Blogs } from '../styles/blogStyle'
import Layout from '../components/layout'
import { BlogPanel } from '../components/blog/blogPanel'

// Old links like /blog/#post-13 point at the post's own page now.
const useLegacyHash = () => useEffect(() => {
  const m = typeof window !== 'undefined' && window.location.hash.match(/^#post-(\d+)$/)
  if (m) navigate(postPath(Number(m[1])), { replace: true })
}, [])

const BlogLayout = () => {
  useLegacyHash()
  return (
    <Layout seo={{ title: "Blog: Notes on AI Systems and Engineering", image: "/og/blog.jpg", imageAlt: "Bhimesh Chauhan: notes on engineering, AI and building products", description: "Essays and reflections from Bhimesh Chauhan on engineering, AI systems, and building products.", structuredData: blogSchema(allPosts) }}>
      <BlogWrapper>
        <h1>Blog: notes on engineering, AI and building products</h1>
        <Blogs className="blog-container">
            <BlogPanel />
        </Blogs>
      </BlogWrapper>
    </Layout>
  )
}

export default BlogLayout
