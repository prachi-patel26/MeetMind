import { useEffect, useRef, useState } from "react";

const noise = (n = 1) => n / 2 - Math.random() * n;

const getXY = (distance, pointIndex, totalPoints) => {
  const angle = ((360 + noise(8)) / totalPoints) * pointIndex * (Math.PI / 180);
  return [distance * Math.cos(angle), distance * Math.sin(angle)];
};

const createParticle = ({ i, t, d, r, particleCount, colors }) => {
  const rotate = noise(r / 10);
  return {
    start: getXY(d[0], particleCount - i, particleCount),
    end: getXY(d[1] + noise(7), particleCount - i, particleCount),
    time: t,
    scale: 1 + noise(0.2),
    color: colors[Math.floor(Math.random() * colors.length)],
    rotate: rotate > 0 ? (rotate + r / 20) * 10 : (rotate - r / 20) * 10
  };
};

function GooeyNav({
  items = [],
  animationTime = 600,
  particleCount = 15,
  particleDistances = [72, 10],
  particleR = 100,
  timeVariance = 300,
  colors = [1, 2, 3, 1, 2, 3, 1, 4],
  initialActiveIndex = 0
}) {
  const containerRef = useRef(null);
  const navRef = useRef(null);
  const filterRef = useRef(null);
  const textRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(initialActiveIndex);

  const makeParticles = (element) => {
    const bubbleTime = animationTime * 2 + timeVariance;
    element.style.setProperty("--time", `${bubbleTime}ms`);

    for (let i = 0; i < particleCount; i += 1) {
      const t = animationTime * 2 + noise(timeVariance * 2);
      const particleState = createParticle({
        i,
        t,
        d: particleDistances,
        r: particleR,
        particleCount,
        colors
      });
      element.classList.remove("active");

      setTimeout(() => {
        const particle = document.createElement("span");
        const point = document.createElement("span");
        particle.classList.add("gooey-particle");
        particle.style.setProperty("--start-x", `${particleState.start[0]}px`);
        particle.style.setProperty("--start-y", `${particleState.start[1]}px`);
        particle.style.setProperty("--end-x", `${particleState.end[0]}px`);
        particle.style.setProperty("--end-y", `${particleState.end[1]}px`);
        particle.style.setProperty("--time", `${particleState.time}ms`);
        particle.style.setProperty("--scale", `${particleState.scale}`);
        particle.style.setProperty("--color", `var(--gooey-color-${particleState.color}, white)`);
        particle.style.setProperty("--rotate", `${particleState.rotate}deg`);

        point.classList.add("gooey-point");
        particle.appendChild(point);
        element.appendChild(particle);

        requestAnimationFrame(() => {
          element.classList.add("active");
        });

        setTimeout(() => {
          particle.remove();
        }, t);
      }, 30);
    }
  };

  const updateEffectPosition = (element) => {
    if (!containerRef.current || !filterRef.current || !textRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const pos = element.getBoundingClientRect();
    const styles = {
      left: `${pos.x - containerRect.x}px`,
      top: `${pos.y - containerRect.y}px`,
      width: `${pos.width}px`,
      height: `${pos.height}px`
    };
    Object.assign(filterRef.current.style, styles);
    Object.assign(textRef.current.style, styles);
    textRef.current.innerText = element.innerText;
  };

  const activate = (element, index) => {
    if (activeIndex === index) return;
    setActiveIndex(index);
    updateEffectPosition(element);

    filterRef.current?.querySelectorAll(".gooey-particle").forEach((particle) => particle.remove());

    if (textRef.current) {
      textRef.current.classList.remove("active");
      void textRef.current.offsetWidth;
      textRef.current.classList.add("active");
    }

    if (filterRef.current) {
      makeParticles(filterRef.current);
    }
  };

  const handleClick = (event, index) => {
    const itemElement = event.currentTarget.parentElement ?? event.currentTarget;
    activate(itemElement, index);
  };

  const handleKeyDown = (event, index) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const itemElement = event.currentTarget.parentElement ?? event.currentTarget;
      activate(itemElement, index);
      const target = document.querySelector(items[index]?.href ?? "");
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  useEffect(() => {
    if (!navRef.current || !containerRef.current) return undefined;
    const activeItem = navRef.current.querySelectorAll(".gooey-item")[activeIndex];
    if (activeItem) {
      updateEffectPosition(activeItem);
      textRef.current?.classList.add("active");
    }

    const resizeObserver = new ResizeObserver(() => {
      const currentActiveItem = navRef.current?.querySelectorAll(".gooey-item")[activeIndex];
      if (currentActiveItem) updateEffectPosition(currentActiveItem);
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, [activeIndex]);

  return (
    <>
      <style>{`
        .gooey-nav {
          --gooey-color-1: #14c9a8;
          --gooey-color-2: #62f3d7;
          --gooey-color-3: #f5a623;
          --gooey-color-4: #edf4ff;
          position: relative;
        }
        .gooey-list {
          position: relative;
          z-index: 3;
          display: flex;
          align-items: center;
          gap: 8px;
          list-style: none;
          margin: 0;
          padding: 4px;
          color: var(--muted);
          text-shadow: 0 1px 1px rgb(0 0 0 / 0.2);
        }
        .gooey-item {
          position: relative;
          cursor: pointer;
          border-radius: 999px;
          color: var(--muted);
          transition: color 220ms ease;
        }
        .gooey-item.active {
          color: #04100e;
          text-shadow: none;
        }
        .gooey-item::after {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          border-radius: 999px;
          background: white;
          opacity: 0;
          transform: scale(0);
          transition: all 300ms ease;
        }
        .gooey-item.active::after {
          opacity: 1;
          transform: scale(1);
        }
        .gooey-link {
          display: inline-block;
          padding: 9px 15px;
          outline: none;
          font-family: var(--font-display);
          font-size: 14px;
          font-weight: 700;
          letter-spacing: 0;
        }
        .gooey-effect {
          position: absolute;
          z-index: 1;
          display: grid;
          place-items: center;
          pointer-events: none;
          opacity: 1;
          border-radius: 999px;
        }
        .gooey-effect.text {
          color: white;
          font-family: var(--font-display);
          font-size: 14px;
          font-weight: 700;
          transition: color 300ms ease;
        }
        .gooey-effect.text.active {
          color: #04100e;
        }
        .gooey-effect.filter {
          filter: blur(7px) contrast(100) blur(0);
          mix-blend-mode: lighten;
        }
        .gooey-effect.filter::before {
          content: "";
          position: absolute;
          inset: -75px;
          z-index: -2;
          background: transparent;
        }
        .gooey-effect.filter::after {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          border-radius: 999px;
          background: white;
          opacity: 0;
          transform: scale(0);
        }
        .gooey-effect.active::after {
          animation: gooey-pill 300ms ease both;
        }
        @keyframes gooey-pill {
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .gooey-particle,
        .gooey-point {
          display: block;
          width: 18px;
          height: 18px;
          border-radius: 999px;
          opacity: 0;
          transform-origin: center;
        }
        .gooey-particle {
          position: absolute;
          top: calc(50% - 8px);
          left: calc(50% - 8px);
          animation: gooey-particle calc(var(--time)) ease 1 -350ms;
        }
        .gooey-point {
          background: var(--color);
          opacity: 1;
          animation: gooey-point calc(var(--time)) ease 1 -350ms;
        }
        @keyframes gooey-particle {
          0% {
            opacity: 1;
            transform: rotate(0deg) translate(calc(var(--start-x)), calc(var(--start-y)));
            animation-timing-function: cubic-bezier(0.55, 0, 1, 0.45);
          }
          70% {
            opacity: 1;
            transform: rotate(calc(var(--rotate) * 0.5)) translate(calc(var(--end-x) * 1.2), calc(var(--end-y) * 1.2));
            animation-timing-function: ease;
          }
          85% {
            opacity: 1;
            transform: rotate(calc(var(--rotate) * 0.66)) translate(calc(var(--end-x)), calc(var(--end-y)));
          }
          100% {
            opacity: 1;
            transform: rotate(calc(var(--rotate) * 1.2)) translate(calc(var(--end-x) * 0.5), calc(var(--end-y) * 0.5));
          }
        }
        @keyframes gooey-point {
          0% {
            opacity: 0;
            transform: scale(0);
            animation-timing-function: cubic-bezier(0.55, 0, 1, 0.45);
          }
          25% {
            transform: scale(calc(var(--scale) * 0.25));
          }
          38%,
          85% {
            opacity: 1;
          }
          65% {
            opacity: 1;
            transform: scale(var(--scale));
            animation-timing-function: ease;
          }
          100% {
            opacity: 0;
            transform: scale(0);
          }
        }
      `}</style>
      <div className="gooey-nav" ref={containerRef}>
        <nav style={{ transform: "translate3d(0,0,0.01px)" }} aria-label="Primary navigation">
          <ul className="gooey-list" ref={navRef}>
            {items.map((item, index) => (
              <li
                className={`gooey-item ${activeIndex === index ? "active" : ""}`}
                key={item.href}
              >
                <a
                  className="gooey-link"
                  href={item.href}
                  onClick={(event) => handleClick(event, index)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <span className="gooey-effect filter" ref={filterRef} />
        <span className="gooey-effect text" ref={textRef} />
      </div>
    </>
  );
}

export default GooeyNav;
