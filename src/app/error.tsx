'use client';
export default function ErrorPage({reset}:{error:Error;reset:()=>void}){return <main id="main" className="login"><section className="panel"><h1>Something didn’t load</h1><p>Please try again. Your account access has not been changed.</p><button onClick={reset}>Try again</button><p><a href="/workspace">Return to workspace</a></p></section></main>}
