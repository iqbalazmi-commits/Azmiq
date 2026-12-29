"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
export type LeatherSlide={src:string;alt:string;label:string;href:string};
/* Carousel inside the leather jacket image area: men's and women's jackets
   only, full jacket visible (object-contain), auto-advance + manual controls. */
export function LeatherJacketCarousel({slides}:{slides:LeatherSlide[]}){
 const [index,setIndex]=useState(0); const [playing,setPlaying]=useState(true); const [hovering,setHovering]=useState(false);
 useEffect(()=>{ if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false); },[]);
 useEffect(()=>{ if(!playing||hovering||slides.length<2) return; const id=window.setInterval(()=>setIndex(i=>(i+1)%slides.length),4000); return ()=>window.clearInterval(id); },[playing,hovering,slides.length]);
 if(!slides.length) return null;
 const go=(d:number)=>setIndex(i=>(i+d+slides.length)%slides.length);
 const s=slides[index];
 return <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-surface-raised" aria-roledescription="carousel" aria-label="Men's and women's leather jackets" onMouseEnter={()=>setHovering(true)} onMouseLeave={()=>setHovering(false)}>
  {/* Only current + next in the DOM: stacked hidden slides would otherwise
      all download when this section scrolls into view. */}
  {slides.map((slide,i)=> i===index || i===(index+1)%slides.length ? <Image key={slide.src} src={slide.src} alt={i===index?slide.alt:""} fill sizes="(min-width:1024px) 46vw, 90vw" loading="lazy" fetchPriority="low" aria-hidden={i!==index} className={"object-contain object-center transition-opacity duration-700 "+(i===index?"opacity-100":"opacity-0")} /> : null)}
  <Link href={s.href} className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/70 to-transparent p-5 pt-14 text-sm font-medium text-white">{s.label}</Link>
  <button type="button" onClick={()=>go(-1)} aria-label="Previous leather jacket" className="absolute left-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow"><ChevronLeft size={18}/></button>
  <button type="button" onClick={()=>go(1)} aria-label="Next leather jacket" className="absolute right-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow"><ChevronRight size={18}/></button>
  <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2">
   {slides.map((_,i)=><button key={i} type="button" onClick={()=>setIndex(i)} aria-label={`Show leather jacket ${i+1} of ${slides.length}`} className={"h-1.5 rounded-full "+(i===index?"w-5 bg-accent":"w-1.5 bg-white/70")} />)}
   <button type="button" onClick={()=>setPlaying(p=>!p)} aria-label={playing?"Pause leather jacket carousel":"Play leather jacket carousel"} className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-ink">{playing?<Pause size={12}/>:<Play size={12}/>}</button>
  </div>
 </div>;
}
