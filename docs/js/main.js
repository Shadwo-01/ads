import { db, collection, getDocs, query, orderBy, Timestamp } from "./firebase-config.js";

const postsGrid = document.getElementById('posts-grid');
const loading = document.getElementById('loading');

function formatDate(timestamp) {
    if (!timestamp) return 'Unknown Date';
    const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

async function fetchPosts() {
    try {
        const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);

        loading.remove();

        if (querySnapshot.empty) {
            postsGrid.innerHTML = '<div style="grid-column: 1/-1; text-align: center;">No posts found.</div>';
            return;
        }

        querySnapshot.forEach((doc) => {
            const post = doc.data();
            const postCard = document.createElement('article');
            postCard.className = 'bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden border border-gray-100 dark:border-gray-700';
            postCard.style.backgroundColor = 'var(--background)'; // Fallback/Overwrite if needed

            // Image Section
            const imageHtml = post.coverImage
                ? `<div style="height: 200px; overflow: hidden;"><img src="${post.coverImage}" alt="${post.title}" style="width: 100%; height: 100%; object-fit: cover; transition: transform 0.3s;"></div>`
                : `<div style="height: 200px; background-color: var(--gray-200); display: flex; align-items: center; justify-content: center; color: var(--gray-500);">No Image</div>`;

            // Content Section
            postCard.innerHTML = `
                <a href="post.html?slug=${post.slug}" style="display: block;">
                    ${imageHtml}
                    <div style="padding: 1.5rem;">
                        <div style="font-size: 0.875rem; color: gray; margin-bottom: 0.5rem;">
                            ${formatDate(post.createdAt)} • ${post.tags ? post.tags[0] : 'General'}
                        </div>
                        <h2 style="font-size: 1.5rem; font-weight: 700; margin-bottom: 0.75rem; line-height: 1.3;">
                            ${post.title}
                        </h2>
                        <p style="color: var(--gray-700); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: 1rem;">
                            ${post.excerpt}
                        </p>
                        <span style="color: var(--primary); font-weight: 500;">Read Article &rarr;</span>
                    </div>
                </a>
            `;

            postsGrid.appendChild(postCard);
        });

    } catch (error) {
        console.error("Error fetching posts:", error);
        loading.innerHTML = 'Error loading posts. Please try again.';
    }
}

fetchPosts();
