import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { educationTopics, FITPHONE_WEBSITE, practicalTopics, SHOW_PRACTICAL_TOOLS, type KnowledgeTopic } from "../lib/knowledge-topics";
import { Icon } from "./Icon";
import { TopicCard } from "./TopicCard";

const TOPIC_PARAM = "onderwerp";

function currentTopic() {
  const id = new URLSearchParams(window.location.search).get(TOPIC_PARAM);
  return [...educationTopics, ...practicalTopics].find((topic) => topic.id === id);
}

function topicHref(id: string) {
  const url = new URL(window.location.href);
  url.searchParams.set(TOPIC_PARAM, id);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function KnowledgeScreen() {
  const [topic, setTopic] = useState(currentTopic);

  useEffect(() => {
    function syncTopic() { setTopic(currentTopic()); }
    window.addEventListener("popstate", syncTopic);
    return () => window.removeEventListener("popstate", syncTopic);
  }, []);

  function openTopic(event: MouseEvent<HTMLAnchorElement>, nextTopic: KnowledgeTopic) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    window.history.pushState({ ...window.history.state, fitphoneTopicReader: true }, "", event.currentTarget.href);
    setTopic(nextTopic);
  }

  function closeTopic() {
    if (window.history.state?.fitphoneTopicReader) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete(TOPIC_PARAM);
    window.history.replaceState(window.history.state, "", url);
    setTopic(undefined);
  }

  function renderTopics(topics: readonly KnowledgeTopic[]) {
    return (
      <ul className="topic-grid knowledge-topics" role="list">
        {topics.map((item) => (
          <li key={item.id} id={`topic-card-${item.id}`}>
            <TopicCard variant="navigation" title={item.title} icon={item.icon} theme={item.theme} decoration="waves" href={topicHref(item.id)} onClick={(event) => openTopic(event, item)} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      <div className="topic-intro">
        <h1 className="fitphone-heading" id="knowledge-heading" tabIndex={-1}>Kennis</h1>
        <p>Ontdek wat je smartphone met je doet en hoe je er bewuster mee om kunt gaan.</p>
      </div>
      <section className="knowledge-section">
        <h2>Begrijp je smartphonegebruik</h2>
        {renderTopics(educationTopics)}
      </section>
      {SHOW_PRACTICAL_TOOLS && (
        <section className="knowledge-section">
          <h2>Zelf aan de slag</h2>
          {renderTopics(practicalTopics)}
        </section>
      )}
      <TopicReader topic={topic} onClose={closeTopic} />
    </>
  );
}

function TopicReader({ topic, onClose }: { topic?: KnowledgeTopic; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<{ y: number; topicId: string }>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (topic) {
      if (!dialog.open) {
        returnTo.current = { y: window.scrollY, topicId: topic.id };
        dialog.showModal();
      }
      dialog.scrollTop = 0;
      closeRef.current?.focus({ preventScroll: true });
    } else if (dialog.open) {
      dialog.close();
      const previous = returnTo.current;
      if (previous) {
        window.scrollTo(0, previous.y);
        const card = document.getElementById(`topic-card-${previous.topicId}`)?.querySelector("a");
        (card ?? document.getElementById("knowledge-heading"))?.focus({ preventScroll: true });
      }
      returnTo.current = null;
    }
  }, [topic]);

  return (
    <dialog
      className="topic-reader"
      ref={dialogRef}
      aria-labelledby="topic-reader-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      {topic && (
        <>
          <header className="topic-reader-bar">
            <button type="button" className="topic-reader-close" ref={closeRef} onClick={onClose}>
              <span className="reader-back-icon"><Icon name="arrow-right" size={19} /></span>
              <span className="reader-close-icon"><Icon name="close" size={19} /></span>
              Terug naar Kennis
            </button>
          </header>
          <article className="topic-article">
            <header className="topic-article-hero" data-topic-theme={topic.theme}>
              <span className="topic-decoration" data-decoration="waves" aria-hidden="true" />
              <span className="topic-symbol"><Icon name={topic.icon} size={34} /></span>
              <p className="topic-article-label">Voorbeeldartikel</p>
              <h2 id="topic-reader-title">{topic.title}</h2>
            </header>
            <div className="topic-article-body">
              <p className="topic-article-lead">{topic.intro}</p>
              {topic.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <a className="topic-article-source" href={topic.websiteUrl ?? FITPHONE_WEBSITE}>Bezoek de Fitphone-website <Icon name="arrow-right" size={17} /></a>
            </div>
          </article>
        </>
      )}
    </dialog>
  );
}
