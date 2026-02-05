import { auth, db, collection, getDocs, query, orderBy, deleteDoc, doc, onAuthStateChanged, signOut, Timestamp } from "../../js/firebase-config.js";

const postsList = document.getElementById('posts-list');
const loading = document.getElementById('loading');
const logoutBtn = document.getElementById('logout-btn');

// Auth Guard
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = 'login.html';
    } else {
        fetchPosts();
    }
});

logoutBtn.addEventListener('click', async () => {
    await signOut(auth);
});

function formatDate(timestamp) {
    if (!timestamp) return 'Unknown Date';
    const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

async function fetchPosts() {
    try {
        const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);

        loading.style.display = 'none';

        if (querySnapshot.empty) {
            postsList.innerHTML = '<div style="text-align: center;">No posts found.</div>';
            return;
        }

        postsList.innerHTML = '';
        querySnapshot.forEach((docSnap) => {
            const post = docSnap.data();
            const id = docSnap.id;

            const div = document.createElement('div');
            div.className = 'post-item';
            div.innerHTML = `
                <div class="post-info">
                    <h3>${post.title}</h3>
                    <p>${formatDate(post.createdAt)} • ${post.slug}</p>
                </div>
                <div style="display: flex; gap: 0.5rem;">
                    <a href="editor.html?id=${id}" class="btn" style="background: var(--gray-200); color: var(--gray-800);">Edit</a>
                    <button class="btn delete-btn" data-id="${id}" style="background: #fee2e2; color: #ef4444;">Delete</button>
                    <a href="../post.html?slug=${post.slug}" target="_blank" class="btn" style="border: 1px solid var(--border);">View</a>
                </div>
            `;
            postsList.appendChild(div);
        });

        // Attach delete listeners
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', handleDelete);
        });

    } catch (error) {
        console.error("Error fetching posts:", error);
        loading.textContent = 'Error loading posts.';
    }
}

async function handleDelete(e) {
    if (!confirm('Are you sure you want to delete this post?')) return;

    const id = e.target.dataset.id;
    try {
        await deleteDoc(doc(db, "posts", id));
        fetchPosts(); // Reload list
    } catch (error) {
        alert("Failed to delete post: " + error.message);
    }
}
