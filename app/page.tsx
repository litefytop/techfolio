import Nav from '@/components/resume/Nav'
import Hero from '@/components/resume/Hero'
import Skills from '@/components/resume/Skills'
import Projects from '@/components/resume/Projects'
import Experience from '@/components/resume/Experience'
import Contact, { Footer } from '@/components/resume/Contact'

// 标准简历版（路由 /）：信息完整主载体，SSG 纯静态，零 3D/视频依赖（蓝图 01）
export default function ResumePage() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Skills />
        <Projects />
        <Experience />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
