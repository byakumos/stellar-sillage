export const metadata = {
  title: '星の香水占い | Stellar Sillage',
  description: 'あなたの星座から、魂が纏うべき香水を読み解きます。',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
