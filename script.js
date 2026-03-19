const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const searchResultsContainer = document.getElementById('search-results');
const favoritesGrid = document.getElementById('favorites-grid');
const loadingIndicator = document.getElementById('loading');
const recipeModal = document.getElementById('recipe-modal');
const modalBody = document.getElementById('modal-body');
const closeModalBtn = document.querySelector('.close-btn');

const tabSearch = document.getElementById('tab-search');
const tabFavorites = document.getElementById('tab-favorites');
const viewSearch = document.getElementById('view-search');
const viewFavorites = document.getElementById('view-favorites');
const suggestedTitle = document.getElementById('suggested-title');

let favorites = JSON.parse(localStorage.getItem('bitefinder_favorites')) || [];
let currentSearchResults = [];
const API_URL = 'https://www.themealdb.com/api/json/v1/1';

searchBtn.addEventListener('click', handleSearch);
searchInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleSearch(); });
tabSearch.addEventListener('click', () => switchTab('search'));
tabFavorites.addEventListener('click', () => switchTab('favorites'));
closeModalBtn.addEventListener('click', () => {recipeModal.classList.add('hidden'); document.body.classList.remove('no-scroll');});
window.addEventListener('click', (e) => {
    if (e.target === recipeModal) {
        recipeModal.classList.add('hidden');
        document.body.classList.remove('no-scroll'); 
    }
});

renderFavorites();
loadSuggestedMeals();

function switchTab(tab) {
    const isSearch = tab === 'search';
    
    tabSearch.classList.toggle('active', isSearch);
    tabFavorites.classList.toggle('active', !isSearch);
    viewSearch.classList.toggle('active', isSearch);
    viewFavorites.classList.toggle('active', !isSearch);
    
    if (!isSearch) renderFavorites();
}

async function handleSearch() {
    const query = searchInput.value.trim();
    if (!query) {
        loadSuggestedMeals();
        return;
    }

    searchResultsContainer.innerHTML = '';
    loadingIndicator.classList.remove('hidden');
    suggestedTitle.classList.add('hidden');

    try {
        const response = await fetch(`${API_URL}/search.php?s=${query}`);
        const data = await response.json();
        
        loadingIndicator.classList.add('hidden');
        currentSearchResults = data.meals || [];
        
        if (!currentSearchResults.length) {
            searchResultsContainer.innerHTML = `<p class="empty-msg">No meals found for "${query}". Try another search!</p>`;
            return;
        }
        suggestedTitle.textContent = `Search results for: "${query}"`;
        suggestedTitle.classList.remove('hidden');
        renderMeals(currentSearchResults, searchResultsContainer);
    } catch (error) {
        loadingIndicator.classList.add('hidden');
        searchResultsContainer.innerHTML = `<p class="empty-msg">Something went wrong. Please try again later.</p>`;
    }
}

async function loadSuggestedMeals() {
    searchResultsContainer.innerHTML = '';
    loadingIndicator.classList.remove('hidden');
    
    suggestedTitle.textContent = 'Suggested For You';
    suggestedTitle.classList.remove('hidden');

    const searchTerms = ['chicken', 'beef', 'pasta', 'pork', 'seafood', 'cake', 'pie', 'soup', 'lamb'];
    const randomTerm = searchTerms[Math.floor(Math.random() * searchTerms.length)];

    try {
        const response = await fetch(`${API_URL}/search.php?s=${randomTerm}`);
        const data = await response.json();
        
        loadingIndicator.classList.add('hidden');
        
        let meals = data.meals || [];
        meals.sort(() => 0.5 - Math.random());
        currentSearchResults = meals.slice(0, 6); 
        renderMeals(currentSearchResults, searchResultsContainer);
    } catch (error) {
        console.error("Error loading suggested meals:", error);
        loadingIndicator.classList.add('hidden');
    }
}

function renderMeals(meals, container) {
    container.innerHTML = '';

    if (!meals.length && container === favoritesGrid) {
        container.innerHTML = `<p class="empty-msg">You haven't saved any favorites yet!</p>`;
        return;
    }

    meals.forEach(meal => {
        const isFav = favorites.some(fav => fav.idMeal === meal.idMeal);
        
        let shortDesc = "Delicious meal ready to be cooked!";
        if (meal.strInstructions) {
            shortDesc = meal.strInstructions.substring(0, 80) + '...';
        }

        const card = document.createElement('div');
        card.className = 'meal-card';
        card.innerHTML = `
            <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
            <div class="meal-info">
                <h3>${meal.strMeal}</h3>
                <p class="meal-category"><i class="fa-solid fa-tag"></i> ${meal.strCategory} | ${meal.strArea}</p>
                <div class="card-actions">
                    <button class="btn-view" onclick="fetchMealDetails('${meal.idMeal}')">View Recipe</button>
                    <button class="btn-fav ${isFav ? 'saved' : ''}" onclick="toggleFavorite('${meal.idMeal}')">
                        <i class="fa-${isFav ? 'solid' : 'regular'} fa-heart"></i> ${isFav ? 'Saved' : 'Save'}
                    </button>
                </div>
                <div class="meal-desc">
                    ${shortDesc}
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

function renderFavorites() {
    renderMeals(favorites, favoritesGrid);
}

function toggleFavorite(id) {
    const mealToAdd = currentSearchResults.find(m => m.idMeal === id) || favorites.find(m => m.idMeal === id);
    if (!mealToAdd) return;

    const existingIndex = favorites.findIndex(fav => fav.idMeal === id);

    if (existingIndex >= 0) {
        favorites.splice(existingIndex, 1);
    } else {
        favorites.push({
            idMeal: mealToAdd.idMeal,
            strMeal: mealToAdd.strMeal,
            strMealThumb: mealToAdd.strMealThumb,
            strCategory: mealToAdd.strCategory,
            strArea: mealToAdd.strArea,
            strInstructions: mealToAdd.strInstructions
        });
    }

    localStorage.setItem('bitefinder_favorites', JSON.stringify(favorites));

    viewSearch.classList.contains('active') 
        ? renderMeals(currentSearchResults, searchResultsContainer) 
        : renderFavorites();
}

async function fetchMealDetails(id) {
    recipeModal.classList.remove('hidden');
    document.body.classList.add('no-scroll');

    modalBody.innerHTML = `
        <div class="modal-layout">
            <div class="modal-left">
                <div class="skeleton skeleton-img"></div>
                <h3 class="section-title skeleton skeleton-text" style="width: 50%;"></h3>
                <div class="ingredients-grid">
                    ${'<div class="skeleton skeleton-box"></div>'.repeat(6)}
                </div>
            </div>
            <div class="modal-right">
                <div class="skeleton skeleton-title"></div>
                <div class="modal-badges">
                    <div class="skeleton skeleton-badge"></div>
                    <div class="skeleton skeleton-badge"></div>
                    <div class="skeleton skeleton-badge"></div>
                </div>
                <h3 class="section-title skeleton skeleton-text" style="width: 40%;"></h3>
                <div class="skeleton skeleton-text"></div>
                <div class="skeleton skeleton-text"></div>
                <div class="skeleton skeleton-text"></div>
                <div class="skeleton skeleton-text" style="width: 70%;"></div>
                <div class="skeleton skeleton-button"></div>
            </div>
        </div>
    `;

    try {
        const response = await fetch(`${API_URL}/lookup.php?i=${id}`);
        const data = await response.json();
        
        showModal(data.meals[0]);
    } catch (error) {
        console.error("Error fetching recipe:", error);
        modalBody.innerHTML = `<p class="empty-msg" style="grid-column: 1 / -1;">Error loading recipe. Please try again.</p>`;
    }
}

function showModal(meal) {
    let ingredientsHTML = '';
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];
        
        if (ingredient && ingredient.trim() !== '') {
            const imgUrl = `https://www.themealdb.com/images/ingredients/${ingredient}-Small.png`;
            ingredientsHTML += `
                <div class="ingredient-item">
                    <img src="${imgUrl}" alt="${ingredient}" loading="lazy">
                    <div>${ingredient}</div>
                    <span class="measure">${measure}</span>
                </div>
            `;
        } else {
            break;
        }
    }

    let tagsHTML = meal.strTags 
        ? meal.strTags.split(',').map(tag => `<span class="badge"><i class="fa-solid fa-hashtag"></i> ${tag.trim()}</span>`).join('') 
        : '';

    modalBody.innerHTML = `
        <div class="modal-layout">
            <div class="modal-left">
                <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="modal-img">
                <h3 class="section-title">Ingredients</h3>
                <div class="ingredients-grid">${ingredientsHTML}</div>
            </div>
            <div class="modal-right">
                <h2 class="modal-title">${meal.strMeal}</h2>
                <div class="modal-badges">
                    <span class="badge"><i class="fa-solid fa-utensils"></i> ${meal.strCategory}</span>
                    <span class="badge"><i class="fa-solid fa-earth-americas"></i> ${meal.strArea}</span>
                    ${tagsHTML}
                </div>
                <h3 class="section-title">Instructions</h3>
                <p class="instructions-text">${meal.strInstructions}</p>
                ${meal.strYoutube ? `<a href="${meal.strYoutube}" target="_blank" class="youtube-btn"><i class="fa-brands fa-youtube"></i> Watch Video Tutorial</a>` : ''}
            </div>
        </div>
    `;

    recipeModal.classList.remove('hidden');
}