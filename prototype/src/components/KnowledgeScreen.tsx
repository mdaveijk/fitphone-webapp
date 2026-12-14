import { ArrowRight, ChevronLeft, X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { educationTopics, FITPHONE_WEBSITE, practicalTopics, SHOW_PRACTICAL_TOOLS, type KnowledgeTopic } from "../lib/knowledge-topics";
import { Icon } from "./Icon";
import { TopicCard } from "./TopicCard";

const TOPIC_PARAM = "onderwerp";
const ARTICLE_STATE = { fitphoneTopicReader: true };

export function KnowledgeScreen() {
  const [params] = useSearchParams();
  const { hash, state } = useLocation();
  const navigate = useNavigate();
  const topicId = params.get(TOPIC_PARAM);
  const topic = [...educationTopics, ...practicalTopics].find(({ id }) => id === topicId);

  function topicDestination(id: string) {
    const search = new URLSearchParams(params);
    search.set(TOPIC_PARAM, id);
    return { search: search.toString(), hash };
  }

  function closeTopic() {
    if (state?.fitphoneTopicReader) {
      navigate(-1);
      return;
    }
    const search = new URLSearchParams(params);
    search.delete(TOPIC_PARAM);
    navigate({ search: search.toString(), hash }, { replace: true, state });
  }

  function renderTopics(topics: readonly KnowledgeTopic[]) {
    return (
      <ul className="topic-grid knowledge-topics" role="list">
        {topics.map((item) => (
          <li key={item.id} id={`topic-card-${item.id}`}>
            <TopicCard
              variant="navigation"
              title={item.title}
              icon={item.icon}
              theme={item.theme}
              decoration="waves"
              to={topicDestination(item.id)}
              state={ARTICLE_STATE}
            />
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
    const scrollArea = dialog.closest(".fitphone-scroll");
    if (topic) {
      if (!dialog.open) {
        returnTo.current = { y: scrollArea?.scrollTop ?? 0, topicId: topic.id };
        dialog.showModal();
      }
      dialog.scrollTop = 0;
      closeRef.current?.focus({ preventScroll: true });
    } else if (dialog.open) {
      dialog.close();
      const previous = returnTo.current;
      if (previous) {
        scrollArea?.scrollTo(0, previous.y);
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
              <span className="reader-back-icon"><Icon glyph={ChevronLeft} size="button" /></span>
              <span className="reader-close-icon"><Icon glyph={X} size="button" /></span>
              Terug naar Kennis
            </button>
          </header>
          <article className="topic-article">
            <header className="topic-article-hero" data-topic-theme={topic.theme}>
              <span className="topic-decoration" data-decoration="waves" aria-hidden="true" />
              <span className="topic-symbol"><Icon glyph={topic.icon} size="featured" /></span>
              <p className="topic-article-label">Voorbeeldartikel</p>
              <h2 id="topic-reader-title">{topic.title}</h2>
            </header>
            <div className="topic-article-body">
              <p className="topic-article-lead">{topic.intro}</p>
              {topic.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <a className="topic-article-source" href={topic.websiteUrl ?? FITPHONE_WEBSITE}>Bezoek de Fitphone-website <Icon glyph={ArrowRight} /></a>
            </div>
          </article>
        </>
      )}
    </dialog>
  );
}
