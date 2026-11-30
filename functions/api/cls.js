// クラスの とっくんランキングの 受けとり口（Cloudflare Pages Functions）。中身は data/classlib.js（ブラウザ・検査と 同じ 部品）
// データベース（D1）は 回答スピードと 同じ「DB」。Google の ログインの 番号は 環境変数 GOOGLE_CLIENT_ID（手順は docs/class-ranking.md）
import CL from "../../data/classlib.js";
export const onRequestGet = ({ request, env }) => CL.handleGet(request, env);
export const onRequestPost = ({ request, env }) => CL.handlePost(request, env);
