import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#FFFFFF",
        }}
      >
        <svg
          width="136"
          height="136"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M21 3C11.611 3 4 10.611 4 20V33.5C4 35.433 5.567 37 7.5 37C9.433 37 11 35.433 11 33.5V30.9C13.86 32.86 17.3 34 21 34C29.56 34 36.5 27.06 36.5 18.5C36.5 9.94 29.56 3 21 3Z"
            fill="#3B5BFD"
          />
          <path
            d="M25.2 12.7H19.6C16.56 12.7 14.1 15.16 14.1 18.2V18.8C14.1 21.84 16.56 24.3 19.6 24.3H25.2"
            stroke="#FFFFFF"
            strokeWidth="3.3"
            strokeLinecap="round"
          />
          <path
            d="M14.7 18.5H23.6"
            stroke="#FFFFFF"
            strokeWidth="3.3"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
