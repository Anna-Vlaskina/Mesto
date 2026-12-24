import './pages/index.css';
import { openModal, closeModal } from './components/modal.js';
import { buildCardElement, deleteCard, likeCard } from './components/card.js';
import { enableValidation, clearValidation, validationConfig } from './components/validation.js';
import { 
  fetchUserData, 
  fetchInitialCards, 
  updateProfileOnServer, 
  addNewCard, 
  handleDeleteCardClick, 
  removeLike, 
  addLike,
  updateProfileAvatar
} from './components/api.js';

const cardTemplateContent = document.querySelector('#card-template').content;
const cardsContainer = document.querySelector('.places__list');
const emptyFavoritesMessage = document.querySelector('.places__empty-state');
const profileSection = document.querySelector('.profile');
const placesSection = document.querySelector('.places');
const routePlaceholder = document.querySelector('.content__route-placeholder');
const routeTitle = routePlaceholder.querySelector('.content__route-title');
const routeDescription = routePlaceholder.querySelector('.content__route-description');
const navigationLinks = document.querySelectorAll('.header__nav-link');
const appState = {
  currentUser: null,
  currentUserId: null,
  cards: []
};
let appIsReady = false;

const profileEditButton = document.querySelector('.profile__edit-button');
const popupTypeEdit = document.querySelector('.popup_type_edit');
const popupFormTypeEdit = popupTypeEdit.querySelector('.popup__content .popup__form');

const nameInput = popupTypeEdit.querySelector('.popup__input_type_name');
const jobInput = popupTypeEdit.querySelector('.popup__input_type_description');

const profileInfo = document.querySelector('.content .profile .profile__info');
const profileTitle = profileInfo.querySelector('.profile__title');
const profileDescription = profileInfo.querySelector('.profile__description');
const profileImage = document.querySelector('.content .profile .profile__image');

const popupTypeImage = document.querySelector('.popup_type_image');
const popupImage = popupTypeImage.querySelector('.popup__image');
const popupTypeImageCaption = popupTypeImage.querySelector('.popup__caption');

const profileAddButton = document.querySelector('.profile__add-button');
const popupTypeNewCard = document.querySelector('.popup_type_new-card');
const popupFormTypeNewCard = popupTypeNewCard.querySelector('.popup__content .popup__form');

const nameCardInput = popupTypeNewCard.querySelector('.popup__input_type_card-name');
const urlCardInput = popupTypeNewCard.querySelector('.popup__input_type_url');

const closeButtons = document.querySelectorAll('.popup__close');

const popupTypeAvatar = document.querySelector('.popup_type_avatar');
const popupFormTypeAvatar = popupTypeAvatar.querySelector('.popup__content .popup__form');

const urlInput = popupFormTypeAvatar.querySelector('.popup__input_type_url');

enableValidation(validationConfig);

// Массив информации о пользователе и карточках
Promise.all([fetchUserData(), fetchInitialCards()])
  .then(([userData, initialCardsFetch]) => {
    appState.currentUser = userData;
    appState.currentUserId = userData._id;
    appState.cards = initialCardsFetch;

    console.log(userData);
    profileTitle.textContent = userData.name;
    profileDescription.textContent = userData.about;

    console.log(userData.avatar);
    console.log(profileImage.src);

    profileImage.style.backgroundImage = `url(${userData.avatar})`;

    console.log(appState.cards);
    appIsReady = true;
    handleRouteChange();
});

window.addEventListener('hashchange', handleRouteChange);

function getCurrentRoute() {
  const hash = window.location.hash;

  if (hash === '#/feed') {
    return { name: 'feed', activeNavigation: 'feed' };
  }
  if (hash === '#/profile') {
    return {
      name: 'profile',
      title: 'Мой профиль',
      description: 'Страница профиля будет добавлена позже.',
      activeNavigation: 'profile'
    };
  }
  if (hash === '#/favorites') {
    return {
      name: 'favorites',
      activeNavigation: 'favorites'
    };
  }

  const userRoute = hash.match(/^#\/users\/([^/]+)$/);
  if (userRoute) {
    return {
      name: 'user',
      title: 'Профиль пользователя',
      description: `Страница пользователя ${userRoute[1]} будет добавлена позже.`,
      activeNavigation: null
    };
  }

  return null;
}

function handleRouteChange() {
  if (!appIsReady) {
    return;
  }

  const route = getCurrentRoute();
  if (!route) {
    if (window.location.hash !== '#/feed') {
      window.location.hash = '#/feed';
    }
    return;
  }

  renderRoute(route);
}

function renderRoute(route) {
  const isFeed = route.name === 'feed';
  const isFavorites = route.name === 'favorites';

  profileSection.classList.toggle('content__route-hidden', !isFeed);
  placesSection.classList.toggle('content__route-hidden', !isFeed && !isFavorites);
  routePlaceholder.classList.toggle('content__route-hidden', isFeed || isFavorites);

  if (isFeed) {
    renderCards(appState.cards);
  } else if (isFavorites) {
    renderCards(appState.cards.filter(card =>
      card.likes.some(user => user._id === appState.currentUserId)
    ));
  } else {
    routeTitle.textContent = route.title;
    routeDescription.textContent = route.description;
  }

  navigationLinks.forEach(link => {
    const isActive = link.dataset.route === route.activeNavigation;
    link.classList.toggle('header__nav-link_active', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

// Заполнение информации пользователя
async function handleSubmitTypeEdit(event) {
  event.preventDefault();
  
  const submitButton = event.submitter;
  const valueNameInput = nameInput.value;
  const valueJobInput = jobInput.value;

  try {
    submitButton.textContent = 'Сохранение...';
    submitButton.disabled = true;

    const updatedData = await updateProfileOnServer(valueNameInput, valueJobInput);

    profileTitle.textContent = updatedData.name;
    profileDescription.textContent = updatedData.about;

    nameInput.value = updatedData.name;
    jobInput.value = updatedData.about;

    closeModal(popupTypeEdit);

    console.log('Данные успешно обновлены:', updatedData);

  } catch (error) {
    console.error('Ошибка при обновлении профиля:', error);

  } finally {
    submitButton.textContent = 'Сохранить';
    submitButton.disabled = false;
  }
}

// Смена аватара
async function handleSubmitTypeAvatar(event, popupElement, inputURL, profileImage) {
  event.preventDefault();
  
  const submitButton = event.submitter;
  const valueUrlInput = inputURL.value;

  try {
    submitButton.textContent = 'Сохранение...';
    submitButton.disabled = true;

    await updateProfileAvatar(valueUrlInput);
    
    profileImage.style.backgroundImage = `url(${valueUrlInput})`;
    
    closeModal(popupElement);
    
  } catch (error) {
    console.error('Ошибка при обновлении аватара:', error);
    
  } finally {
    submitButton.textContent = 'Сохранить';
    submitButton.disabled = false;
  }
}

// Создание карточки
async function createNewСard(event, nameInput, urlInput, popupElement) {
  event.preventDefault();

  const submitButton = event.submitter;
  const valueNameCardInput = nameInput.value;
  const valueUrlInput = urlInput.value;
  try {
    submitButton.textContent = 'Сохранение...';
    submitButton.disabled = true;

    const response = await addNewCard(valueNameCardInput, valueUrlInput);
    const cardElement = createCardElement(response, appState.currentUserId);
    appState.cards.push(response);
    cardsContainer.prepend(cardElement);

    closeModal(popupElement);
    event.target.reset();

  } catch (error) {
    console.error('Ошибка при обновлении аватара:', error);
    
  } finally {
    submitButton.textContent = 'Сохранить';
    submitButton.disabled = false;
  }
}

// Добавление карточки на страницу
function appendCard(cardData, meId) {
  const newCard = createCardElement(cardData, meId);
  cardsContainer.appendChild(newCard);
}

function renderCards(cardsToRender) {
  cardsContainer.innerHTML = '';
  cardsToRender.forEach(card => appendCard(card, appState.currentUserId));
  emptyFavoritesMessage.classList.toggle(
    'places__empty-state_visible',
    window.location.hash === '#/favorites' && cardsToRender.length === 0
  );
}

function createCardElement(cardData, meId) {
  return buildCardElement(
    cardTemplateContent,
    deleteCard,
    handleDeleteCardClick,
    likeCard,
    removeLike,
    addLike,
    openImage,
    cardData,
    meId,
    updateCardInState,
    removeCardFromState
  );
}

function updateCardInState(updatedCard) {
  const cardIndex = appState.cards.findIndex(card => card._id === updatedCard._id);
  if (cardIndex !== -1) {
    appState.cards[cardIndex] = updatedCard;
    refreshCardsForCurrentRoute();
  }
}

function removeCardFromState(cardId) {
  appState.cards = appState.cards.filter(card => card._id !== cardId);
  refreshCardsForCurrentRoute();
}

function refreshCardsForCurrentRoute() {
  const route = getCurrentRoute();
  if (route && (route.name === 'feed' || route.name === 'favorites')) {
    renderRoute(route);
  }
}

// Открытие попапа профиля
profileEditButton.addEventListener('click', () => {
  fillProfileForm(nameInput, jobInput);
  clearValidation(popupFormTypeEdit, validationConfig);
  openModal(popupTypeEdit);
});

// Автоматическое заполнение попапа профиля
function fillProfileForm(inputName, inputJob) {
  inputName.value = profileTitle.textContent;
  inputJob.value = profileDescription.textContent;
}

// Открытие попапа обновления аватара
profileImage.addEventListener('click', () => {
  popupFormTypeAvatar.reset();
  clearValidation(popupFormTypeAvatar, validationConfig);
  openModal(popupTypeAvatar);
});

// Открытие попапа добавления карточки
profileAddButton.addEventListener('click', () => {
  popupFormTypeNewCard.reset();
  clearValidation(popupFormTypeNewCard, validationConfig);
  openModal(popupTypeNewCard);
});

// Открытие попапа картинки
function openImage(event) {
  const clickedCard = event.currentTarget;
  const imageUrl = clickedCard.src;
  const imageAlt = clickedCard.alt;

  popupImage.src = imageUrl;
  popupImage.alt = imageAlt;
  popupTypeImageCaption.textContent = imageAlt;

  openModal(popupTypeImage);
}

// Закрытие любой формы по кнопке в попапе
closeButtons.forEach(button => {
  button.addEventListener('click', () => {
    const popup = button.closest('.popup');
    closeModal(popup);
  });
});

// Клик по оверлею
function handleOverlayClick(event) {
  if (event.target === event.currentTarget) {
    closeModal(event.currentTarget);
  }
}

// Закрытие всех модальных окон по оверлею
popupTypeEdit.addEventListener('click', handleOverlayClick);
popupTypeImage.addEventListener('click', handleOverlayClick);
popupTypeNewCard.addEventListener('click', handleOverlayClick);
popupTypeAvatar.addEventListener('click', handleOverlayClick);

// Отправка формы информации о пользователе
popupFormTypeEdit.addEventListener('submit', (event) => {
  handleSubmitTypeEdit(event);
});

// Отправка формы новой карточки
popupFormTypeNewCard.addEventListener('submit', (event) => {
  createNewСard(event, nameCardInput, urlCardInput, popupTypeNewCard);
});

// Обновление аватара
popupFormTypeAvatar.addEventListener('submit', (event) => {
  handleSubmitTypeAvatar(event, popupTypeAvatar, urlInput, profileImage);
});
