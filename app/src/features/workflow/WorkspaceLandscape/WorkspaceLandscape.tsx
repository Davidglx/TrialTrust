import { LandscapeRoot } from './WorkspaceLandscape.styles';
export function WorkspaceLandscape() {
  return (
    <LandscapeRoot
      className="workspace-landscape"
      viewBox="0 0 1600 750"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="landscape-sky"
          x1="800"
          y1="0"
          x2="800"
          y2="750"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#fafcfd" />
          <stop offset="1" stopColor="#dce6e9" />
        </linearGradient>
        <linearGradient
          id="landscape-front"
          x1="800"
          y1="400"
          x2="800"
          y2="750"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#8f9a65" />
          <stop offset="1" stopColor="#354e3d" />
        </linearGradient>
        <pattern id="landscape-grass" width="35" height="31" patternUnits="userSpaceOnUse">
          <path d="m5 28 2-5m13-9 1-5m8 17 3-4" stroke="#e7d69a" strokeWidth="1" opacity=".28" />
        </pattern>
      </defs>
      <path fill="url(#landscape-sky)" d="M0 0h1600v750H0z" />
      <circle cx="1320" cy="280" r="82" fill="#f3e8bd" opacity=".5" />
      <path
        d="M0 500C190 470 290 320 500 405S870 600 1140 420 1440 380 1600 340V750H0V500Z"
        fill="#bcc8c6"
      />
      <path
        d="M0 610c230-140 330-155 560-50s420 60 600-40 330-70 440-40v270H0V610Z"
        fill="#9babaa"
      />
      <path
        d="M0 565c130-30 255 25 385 110s365-10 540-55 355-20 675-100v230H0V565Z"
        fill="url(#landscape-front)"
      />
      <path
        d="M0 565c130-30 255 25 385 110s365-10 540-55 355-20 675-100v230H0V565Z"
        fill="url(#landscape-grass)"
      />
      <path
        d="M30 610c150-12 200 40 330 100m740-70c190-20 350-45 480-90"
        stroke="#f7e4a8"
        strokeWidth="1"
        opacity=".4"
      />
    </LandscapeRoot>
  );
}
