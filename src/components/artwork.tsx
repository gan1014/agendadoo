import {
  ArrowUpRight,
  Bot,
  Check,
  Globe2,
  Heart,
  MessageCircle,
  Search,
  Send,
  Sparkles,
} from "lucide-react";

export function Sculpture() {
  return (
    <svg
      viewBox="0 0 700 700"
      className="sculpture"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ribbon" x1="0%" y1="0%" x2="88%" y2="100%">
          <stop stopColor="#FBFEEB" />
          <stop offset=".18" stopColor="#DCFE50" />
          <stop offset=".48" stopColor="#DCFE50" />
          <stop offset=".77" stopColor="#4A172C" />
          <stop offset="1" stopColor="#1A1A1A" />
        </linearGradient>

        <linearGradient id="wine" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop stopColor="#232323" />
          <stop offset=".5" stopColor="#4A172C" />
          <stop offset="1" stopColor="#1A1A1A" />
        </linearGradient>

        <radialGradient id="aura">
          <stop stopColor="#DCFE50" stopOpacity=".13" />
          <stop offset="1" stopColor="#DCFE50" stopOpacity="0" />
        </radialGradient>

        <path
          id="orbit"
          d="M160 472
             C49 344 178 223 298 278
             C414 330 374 534 501 476
             C634 415 547 138 359 157
             C229 169 188 329 258 428
             C326 523 435 489 483 360"
        />
      </defs>

      <circle cx="350" cy="350" r="330" fill="url(#aura)" />

      <g opacity=".16" stroke="#FBFEEB">
        <circle cx="350" cy="350" r="290" />
        <circle cx="350" cy="350" r="255" strokeDasharray="3 9" />
        <path d="M350 30V670M30 350H670" strokeDasharray="2 10" />
      </g>

      <g transform="rotate(-16 350 350)" strokeLinecap="round">
        {Array.from({ length: 26 }, (_, index) => {
          const depth = 26 - index;

          return (
            <use
              key={index}
              href="#orbit"
              transform={`translate(${depth * 0.7} ${depth * 1.2})`}
              stroke="url(#wine)"
              strokeWidth="100"
            />
          );
        })}

        <use href="#orbit" stroke="url(#ribbon)" strokeWidth="100" />

        <use
          href="#orbit"
          stroke="#FBFEEB"
          strokeOpacity=".2"
          strokeWidth="94"
          strokeDasharray="1 5"
        />

        <use
          href="#orbit"
          stroke="#FBFEEB"
          strokeOpacity=".2"
          strokeWidth="2"
        />
      </g>

      <g fill="#DCFE50">
        <path d="M532 97l7 22 22 7-22 7-7 22-7-22-22-7 22-7z" />
        <circle cx="117" cy="232" r="5" />
        <circle cx="571" cy="501" r="4" />
      </g>

      <g stroke="#FBFEEB" opacity=".45">
        <path d="M566 230h24m-12-12v24" />
        <path d="M173 535h20m-10-10v20" />
      </g>
    </svg>
  );
}

export function ServiceArtwork({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="service-art art-web" aria-hidden="true">
        <div className="mini-browser">
          <div className="browser-bar">
            <i />
            <i />
            <i />
            <span />
          </div>

          <div className="browser-content">
            <Globe2 size={22} />
            <strong>
              Think
              <br />
              bigger.
            </strong>
            <div className="mini-button">
              Explore <ArrowUpRight size={12} />
            </div>

            <div className="browser-orb" />
          </div>
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="service-art art-automation" aria-hidden="true">
        <div className="flow-node">
          <MessageCircle size={17} />
          New enquiry
        </div>

        <div className="flow-line" />

        <div className="flow-node flow-active">
          <Bot size={19} />
          Instant response
        </div>

        <div className="flow-line" />

        <div className="flow-node">
          <Check size={17} />
          Lead organised
        </div>
      </div>
    );
  }

  if (index === 2) {
    return (
      <div className="service-art art-social" aria-hidden="true">
        <div className="social-post">
          <Sparkles size={28} />

          <strong>
            Make
            <br />
            it matter.
          </strong>

          <div>
            <Heart size={18} />
            <MessageCircle size={18} />
            <Send size={18} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="service-art art-marketing" aria-hidden="true">
      <div className="search-pill">
        <Search size={18} />
        Find your business
      </div>

      <svg viewBox="0 0 260 130" fill="none">
        <path
          d="M10 116H250M10 75H250M10 34H250"
          stroke="#FBFEEB"
          opacity=".13"
          strokeDasharray="4 5"
        />

        <path
          d="M12 111C60 111 54 77 101 83S154 42 191 49S220 30 243 13"
          stroke="#DCFE50"
          strokeWidth="4"
          strokeLinecap="round"
        />

        <path
          d="M224 13H243V32"
          stroke="#DCFE50"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
