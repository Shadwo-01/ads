import { auth, db, doc, getDoc, addDoc, updateDoc, collection, Timestamp, storage, ref, uploadBytes, getDownloadURL, onAuthStateChanged } from "../../js/firebase-config.js";

const form = document.getElementById('post-form');
const titleInput = document.getElementById('title');
const slugInput = document.getElementById('slug');
const excerptInput = document.getElementById('excerpt');
const ctrTextInput = document.getElementById('ctr-text');
const ctrLinkInput = document.getElementById('ctr-link');
const youtubeUrlInput = document.getElementById('youtube-url');
const imageInput = document.getElementById('image-file');
const imagePreview = document.getElementById('image-preview');
const saveBtn = document.getElementById('save-btn');
const pageTitle = document.getElementById('page-title');

let quill;
let currentPostId = null;
let currentImageUrl = "";

const mainContainer = document.getElementById('editor-main');

// Auth Guard
onAuthStateChanged(auth, (user) => {
    if (!user) {
        console.log("User not logged in, redirecting...");
        window.location.href = 'login.html';
    } else {
        console.log("User logged in:", user.email);
        initEditor();
        mainContainer.style.display = 'block';
    }
});

function initEditor() {
    // Initialize Quill
    quill = new Quill('#editor', {
        theme: 'snow',
        modules: {
            toolbar: [
                [{ 'header': [1, 2, 3, false] }],
                ['bold', 'italic', 'underline', 'strike'],
                [{ 'color': [] }, { 'background': [] }],
                [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                ['link', 'image', 'video'],
                ['clean']
            ]
        }
    });

    // Check URL for ID
    const urlParams = new URLSearchParams(window.location.search);
    currentPostId = urlParams.get('id');

    if (currentPostId) {
        pageTitle.textContent = 'Edit Post';
        saveBtn.textContent = 'Update Post';
        loadPost(currentPostId);
    }

    // Auto-slug
    titleInput.addEventListener('input', () => {
        if (!currentPostId) { // Only auto-generate for new posts
            const slug = titleInput.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
            slugInput.value = slug;
        }
    });

    // Image Preview
    imageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                imagePreview.innerHTML = `<img src="${e.target.result}" style="width:100%; height:100%; object-fit:cover;">`;
            }
            reader.readAsDataURL(file);
        }
    });
}

async function loadPost(id) {
    try {
        const docSnap = await getDoc(doc(db, "posts", id));
        if (docSnap.exists()) {
            const data = docSnap.data();
            titleInput.value = data.title;
            slugInput.value = data.slug;
            excerptInput.value = data.excerpt || "";
            ctrTextInput.value = data.ctrText || "";
            ctrLinkInput.value = data.ctrLink || "";
            youtubeUrlInput.value = data.youtubeUrl || "";
            quill.root.innerHTML = data.content;

            if (data.coverImage) {
                currentImageUrl = data.coverImage;
                imagePreview.innerHTML = `<img src="${currentImageUrl}" style="width:100%; height:100%; object-fit:cover;">`;
            }
        }
    } catch (error) {
        console.error("Error loading post:", error);
        alert("Error loading post data.");
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    console.log("Form submitted. Saving...");
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    try {
        let imageUrl = currentImageUrl;

        // Upload Image if selected
        if (imageInput.files[0]) {
            console.log("Compressing image...");
            saveBtn.textContent = "Compressing...";
            const file = imageInput.files[0];

            try {
                const compressedBlob = await compressImage(file);
                console.log(`Original size: ${(file.size / 1024).toFixed(2)}KB, Compressed: ${(compressedBlob.size / 1024).toFixed(2)}KB`);

                saveBtn.textContent = "Uploading...";
                const storageRef = ref(storage, `covers/${Date.now()}_${file.name}`);
                const snapshot = await uploadBytes(storageRef, compressedBlob);
                imageUrl = await getDownloadURL(snapshot.ref);
                console.log("Image uploaded:", imageUrl);
            } catch (compressionError) {
                console.warn("Compression failed, falling back to original file:", compressionError);
                saveBtn.textContent = "Uploading (Uncompressed)...";
                const storageRef = ref(storage, `covers/${Date.now()}_${file.name}`);
                const snapshot = await uploadBytes(storageRef, file);
                imageUrl = await getDownloadURL(snapshot.ref);
            }
        }

        const postData = {
            title: titleInput.value,
            slug: slugInput.value,
            excerpt: excerptInput.value,
            content: quill.root.innerHTML,
            coverImage: imageUrl,
            ctrText: ctrTextInput.value,
            ctrLink: ctrLinkInput.value,
            youtubeUrl: youtubeUrlInput.value,
            tags: ["General"], // Default tag for now
            updatedAt: Timestamp.now()
        };

        if (currentPostId) {
            console.log("Updating document...", currentPostId);
            await updateDoc(doc(db, "posts", currentPostId), postData);
            alert("Post updated successfully!");
        } else {
            console.log("Creating new document...");
            postData.createdAt = Timestamp.now();
            await addDoc(collection(db, "posts"), postData);
            alert("Post created successfully!");
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error("Error saving post:", error);
        alert("CRITICAL ERROR: " + error.message + "\nCheck console for details.");
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = currentPostId ? "Update Post" : "Publish Post";
    }
});

function compressImage(file, maxWidth = 1200, quality = 0.8) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = (height * maxWidth) / width;
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    resolve(blob);
                }, 'image/jpeg', quality);
            };
            img.onerror = (error) => reject(error);
        };
        reader.onerror = (error) => reject(error);
    });
}
