import { db, collection, getDocs, query, where, Timestamp } from "./firebase-config.js";

const loading = document.getElementById('loading');
const container = document.getElementById('post-container');

// Elements
const titleEl = document.getElementById('post-title');
const metaEl = document.getElementById('post-meta');
const imageEl = document.getElementById('post-image');
const contentEl = document.getElementById('post-content');
const ctrWidget = document.getElementById('ctr-widget');
const ctrBtn = document.getElementById('ctr-btn');
const videoWidget = document.getElementById('video-widget');
const videoFrame = document.getElementById('video-frame');

function formatDate(timestamp) {
    if (!timestamp) return 'Unknown Date';
    const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function getYouTubeId(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

async function fetchPost() {
    const urlParams = new URLSearchParams(window.location.search);
    const slug = urlParams.get('slug');

    if (!slug) {
        loading.innerHTML = 'Post not found (No slug provided).';
        return;
    }

    try {
        const q = query(collection(db, "posts"), where("slug", "==", slug));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            loading.innerHTML = 'Post not found.';
            return;
        }

        const post = querySnapshot.docs[0].data();

        // Populate DOM
        document.title = `${post.title} | Ads Blog`;
        titleEl.textContent = post.title;
        metaEl.textContent = `${formatDate(post.createdAt)} • ${post.tags ? post.tags.join(', ') : 'General'}`;

        if (post.coverImage) {
            imageEl.innerHTML = `<img src="${post.coverImage}" alt="${post.title}" style="width: 100%;">`;
        } else {
            imageEl.style.display = 'none';
        }

        contentEl.innerHTML = post.content;

        // Custom features
        if (post.ctrLink || post.ctrText) {
            ctrWidget.classList.remove('hidden');
            ctrBtn.href = post.ctrLink || "#";
            ctrBtn.textContent = post.ctrText || "Click Here";
        }

        const videoId = post.youtubeUrl ? getYouTubeId(post.youtubeUrl) : null;
        if (videoId) {
            videoWidget.classList.remove('hidden');
            videoFrame.src = `https://www.youtube.com/embed/${videoId}`;
        }

        loading.classList.add('hidden');
        container.classList.remove('hidden');

    } catch (error) {
        console.error("Error fetching post:", error);
        loading.innerHTML = 'Error loading post.';
    }
}

fetchPost();
