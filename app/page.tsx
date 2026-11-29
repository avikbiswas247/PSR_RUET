"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT,
  parseHomepagePhotographyContent,
} from "@/lib/homepage-featured-photos";

const practice = [
  { number: "01", title: "Go out and shoot", text: "Photo walks and shared field time, learning to notice what is already around us." },
  { number: "02", title: "Learn together", text: "A welcoming place to experiment, exchange ideas and grow at your own pace." },
  { number: "03", title: "Show your work", text: "Exhibitions and community showcases that give every point of view room to be seen." },
];

const shotClasses = ["home-photo-tall", "", "", "home-photo-wide"];

export default function Home() {
  const [content, setContent] = useState(DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT);
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/homepage/featured-photos", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        const payload = await response.json();
        return parseHomepagePhotographyContent(payload.data);
      })
      .then((photography) => {
        if (!cancelled && photography) setContent(photography);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveHeroSlide((current) => (current + 1) % content.heroCarousel.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [content.heroCarousel.length]);

  const showHeroSlide = (index: number) => {
    setActiveHeroSlide((index + content.heroCarousel.length) % content.heroCarousel.length);
  };

  return (
    <main className="home-page">
      <section className="home-hero" id="discover" role="region" aria-roledescription="carousel" aria-label="Featured photographs from PSR">
        {content.heroCarousel.map((slide, index) => (
          <img
            key={`${slide.image}-${index}`}
            className={`home-hero-image ${activeHeroSlide === index ? "is-active" : ""}`}
            src={slide.image}
            alt={activeHeroSlide === index ? `Photograph ${index + 1} from the Photographic Society of RUET` : ""}
            aria-hidden={activeHeroSlide !== index}
            style={{ objectPosition: slide.focus }}
            fetchPriority={index === 0 ? "high" : "auto"}
          />
        ))}
        <div className="home-hero-shade" aria-hidden="true" />
        <div className="home-hero-topline">
          <span>PHOTOGRAPHIC SOCIETY OF RUET</span>
          <span>RAJSHAHI · BANGLADESH</span>
        </div>

        <div className="home-hero-copy">
          <p className="home-eyebrow"><span /> A COMMUNITY BEHIND THE CAMERA</p>
          <h1>Look closer.<br />See <em>more.</em></h1>
          <p className="home-hero-lede">A photographic society for curious eyes, shared moments and the stories we find along the way.</p>
          <div className="home-hero-actions">
            <Link href="/gallery" className="home-button home-button-primary">Enter the gallery <span aria-hidden="true">↗</span></Link>
            <Link href="/membership" className="home-button home-button-quiet">Become a member <span aria-hidden="true">↗</span></Link>
          </div>
        </div>

        <div className="home-hero-caption"><span>THE ART OF PAYING ATTENTION</span></div>
        <a className="home-scroll-cue" href="#society"><span>SCROLL TO EXPLORE</span><i aria-hidden="true" /></a>
        <div className="home-carousel-controls" role="group" aria-label="Hero photograph controls">
          <button type="button" className="home-carousel-arrow" aria-label="Previous photograph" onClick={() => showHeroSlide(activeHeroSlide - 1)}>←</button>
          <div className="home-carousel-dots">
            {content.heroCarousel.map((slide, index) => (
              <button
                key={`${slide.image}-indicator-${index}`}
                type="button"
                className={`home-carousel-dot ${activeHeroSlide === index ? "is-active" : ""}`}
                aria-label={`Show photograph ${index + 1} of ${content.heroCarousel.length}`}
                aria-pressed={activeHeroSlide === index}
                onClick={() => showHeroSlide(index)}
              />
            ))}
          </div>
          <span className="home-carousel-count">{String(activeHeroSlide + 1).padStart(2, "0")} / {String(content.heroCarousel.length).padStart(2, "0")}</span>
          <button type="button" className="home-carousel-arrow" aria-label="Next photograph" onClick={() => showHeroSlide(activeHeroSlide + 1)}>→</button>
        </div>
      </section>

      <section className="home-society" id="society">
        <div className="home-section-label"><span>01 / THE SOCIETY</span><span>MADE FOR PEOPLE WHO LOVE TO SEE</span></div>
        <div className="home-society-intro">
          <h2>Photography is<br />a way of <em>seeing.</em></h2>
          <div className="home-society-copy">
            <p className="home-lead">We are a community of photographers at RUET, brought together by curiosity and a love of making images.</p>
            <p>Come with a camera or a phone. Find inspiration, learn from one another and make room for a different point of view.</p>
            <Link className="home-text-link" href="/membership">Find your place in PSR <span aria-hidden="true">↗</span></Link>
          </div>
        </div>

        <div className="home-practice">
          {practice.map((item) => (
            <article className="home-practice-item" key={item.number}>
              <span className="home-practice-number">{item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-field" id="in-the-field">
        <div className="home-section-label"><span>02 / IN THE FIELD</span><span>THE VIEW IS BETTER IN COMPANY</span></div>
        <div className="home-field-heading">
          <h2>Out there,<br /><em>together.</em></h2>
          <div>
            <p>Photo walks, shared discoveries and the conversations that happen between frames.</p>
            <Link className="home-text-link" href="/events">Find a photo walk <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <div className="home-field-grid">
          {content.societyPhotos.map((photo, index) => (
            <figure className={`home-field-card home-field-card-${index + 1}`} key={`${photo.image}-${index}`}>
              <div className="home-field-image">
                <img src={photo.image} alt={photo.title} loading="lazy" decoding="async" style={{ objectPosition: photo.focus }} />
                <span className="home-field-index">0{index + 1}</span>
              </div>
              <figcaption className="home-field-caption">
                <div className="home-field-caption-copy">
                  <h3>{photo.title}</h3>
                  <p>{photo.caption}</p>
                </div>
                {photo.credit && (photo.creditUrl
                  ? <a className="home-field-credit" href={photo.creditUrl} target="_blank" rel="noreferrer">{photo.credit}</a>
                  : <span className="home-field-credit">{photo.credit}</span>)}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="home-gallery" id="gallery">
        <div className="home-section-label"><span>03 / MEMBER PHOTOGRAPHY</span><span>FOUR FRAMES · MANY WAYS OF SEEING</span></div>
        <div className="home-gallery-heading">
          <h2>Through<br />our <em>eyes.</em></h2>
          <p>Small moments, distant places and familiar scenes made new by the people who frame them.</p>
        </div>

        <div className="home-photo-grid">
          {content.photos.map((photo, index) => (
            <article className={`home-photo ${shotClasses[index]}`} key={`${photo.title}-${index}`}>
              <div className="home-photo-image">
                <img
                  src={photo.image}
                  alt={photo.title}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: photo.focus }}
                />
                <span className="home-photo-index">{String(index + 1).padStart(2, "0")}</span>
              </div>
              <div className="home-photo-caption">
                <h3>{photo.title}</h3>
                <span>{photo.type}</span>
              </div>
            </article>
          ))}
        </div>

        <div className="home-gallery-foot">
          <span>PHOTOGRAPHS FROM THE PSR COMMUNITY</span>
          <Link href="/gallery">Spend time in the gallery <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="home-join" id="membership">
        <div className="home-section-label"><span>04 / YOUR NEXT CHAPTER</span><span>OPEN TO THE CURIOUS</span></div>
        <div className="home-join-body">
          <p className="home-eyebrow"><span /> BRING YOUR POINT OF VIEW</p>
          <h2>Make room<br />for <em>your story.</em></h2>
          <p>Meet people who notice the details, take the long way home and always have one more frame to make.</p>
          <Link href="/membership" className="home-button home-button-primary">Join the society <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="home-join-note"><span>PSR</span><span>YOUR VIEW. YOUR VOICE. YOUR COMMUNITY.</span></div>
      </section>

      <section className="home-gatherings" id="gatherings">
        <div className="home-section-label"><span>05 / OUT THERE, TOGETHER</span><span>MAKE SOMETHING HAPPEN</span></div>
        <div className="home-gatherings-grid">
          <div className="home-gatherings-copy">
            <h2>Good frames<br />happen <em>together.</em></h2>
            <p>Walk, learn, exhibit and share the photographs that stay with you. There is always another way to see the world.</p>
          </div>
          <div className="home-gatherings-links">
            <Link href="/events" className="home-gathering-link">
              <span className="home-gathering-index">01</span>
              <span><strong>Photo walks &amp; events</strong><small>Meet the society beyond the screen.</small></span>
              <span className="home-gathering-arrow" aria-hidden="true">↗</span>
            </Link>
            <Link href="/exhibitions" className="home-gathering-link">
              <span className="home-gathering-index">02</span>
              <span><strong>Exhibitions</strong><small>See what our community is making.</small></span>
              <span className="home-gathering-arrow" aria-hidden="true">↗</span>
            </Link>
            <Link href="/alumni" className="home-gathering-link">
              <span className="home-gathering-index">03</span>
              <span><strong>Our alumni</strong><small>Stay connected through photography.</small></span>
              <span className="home-gathering-arrow" aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
