"use client"
import { useState } from 'react'
import MdEditor from './MdEditor'

export default function MdEditorField() {
  const [value, setValue] = useState<string>(defaultMd)
  return (
    <>
      <MdEditor value={value} onChange={setValue} />
      <textarea name="body_md" className="sr-only" readOnly value={value} />
    </>
  )
}

const defaultMd = `---
title: ""
subtitle: ""
starred: false
tags: []
---

# New Gist

> TL;DR: Summarize the key idea.

\`\`\`ts
console.log('Hello X')
\`\`\`
`

