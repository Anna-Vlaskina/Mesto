import './pages/index.css';
import { openModal, closeModal } from './components/modal.js';
import { buildCardElement, deleteCard, likeCard } from './components/card.js';
import { enableValidation, clearValidation, validationConfig } from './components/validation.js';
import { 
  fetchUserData, 
  fetchUsers,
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
const emptyCardsMessage = document.querySelector('.places__empty-state');
const profileSection = document.querySelector('.profile');
const feedHomeSection = document.querySelector('.feed-home');
const placesSection = document.querySelector('.places');
const feedHeading = document.querySelector('.places__heading');
const feedAddButton = document.querySelector('.feed-home__cta-button');
const routePlaceholder = document.querySelector('.content__route-placeholder');
const routeTitle = routePlaceholder.querySelector('.content__route-title');
const routeDescription = routePlaceholder.querySelector('.content__route-description');
const routeBackLink = routePlaceholder.querySelector('.content__route-link');
const navigationLinks = document.querySelectorAll('.header__nav-link');
const appState = {
  currentUser: null,
  currentUserId: null,
  cards: [],
  users: null,
  usersPromise: null
};
let appIsReady = false;
let isCurrentProfile = false;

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
    let userId = userRoute[1];
    try {
      userId = decodeURIComponent(userId);
    } catch (error) {
      userId = userRoute[1];
    }

    return {
      name: 'user',
      userId,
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
  const isCurrentUserProfile = route.name === 'profile';
  const isUserProfile = route.name === 'user';
  const displaysCards = isFeed || isCurrentUserProfile || isFavorites || isUserProfile;

  profileSection.classList.toggle('content__route-hidden', !isCurrentUserProfile);
  feedHomeSection.classList.toggle('content__route-hidden', !isFeed);
  placesSection.classList.toggle('content__route-hidden', !displaysCards);
  feedHeading.classList.toggle('content__route-hidden', !isFeed);
  routePlaceholder.classList.toggle(
    'content__route-hidden',
    isFeed || isFavorites || isCurrentUserProfile
  );

  if (isFeed) {
    renderCards(appState.cards);
  } else if (isCurrentUserProfile) {
    renderProfileData(appState.currentUser, true);
    renderCards(
      appState.cards.filter(card => card.owner && card.owner._id === appState.currentUserId),
      'У вас пока нет опубликованных карточек.'
    );
  } else if (isFavorites) {
    renderCards(appState.cards.filter(card =>
      card.likes.some(user => user._id === appState.currentUserId)
    ), 'В избранном пока нет карточек. Отмечайте понравившиеся публикации лайком, чтобы сохранить их здесь.');
  } else if (isUserProfile) {
    renderUserRoute(route.userId);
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

function renderProfileData(user, canEdit) {
  profileTitle.textContent = user.name;
  profileDescription.textContent = user.about;
  profileImage.style.backgroundImage = user.avatar ? `url(${user.avatar})` : 'none';
  profileEditButton.classList.toggle('content__route-hidden', !canEdit);
  profileAddButton.classList.toggle('content__route-hidden', !canEdit);
  profileImage.classList.toggle('profile__image_readonly', !canEdit);
  isCurrentProfile = canEdit;
}

function renderUserRoute(userId) {
  profileSection.classList.add('content__route-hidden');
  placesSection.classList.add('content__route-hidden');
  cardsContainer.innerHTML = '';
  emptyCardsMessage.classList.remove('places__empty-state_visible');
  routePlaceholder.classList.remove('content__route-hidden');
  routeBackLink.classList.add('content__route-hidden');
  isCurrentProfile = false;

  if (appState.users) {
    displayUserProfile(userId, appState.users);
    return;
  }

  routeTitle.textContent = 'Загрузка профиля';
  routeDescription.textContent = 'Подождите, данные пользователя загружаются.';

  getUsers()
    .then(users => {
      if (isCurrentUserRoute(userId)) {
        displayUserProfile(userId, users);
      }
    })
    .catch(error => {
      console.error('Ошибка при загрузке пользователей:', error);
      if (isCurrentUserRoute(userId)) {
        showProfileMessage(
          'Не удалось загрузить профиль',
          'Попробуйте перейти к профилю позже.',
          true
        );
      }
    });
}

function getUsers() {
  if (appState.users) {
    return Promise.resolve(appState.users);
  }

  if (!appState.usersPromise) {
    appState.usersPromise = fetchUsers()
      .then(users => {
        appState.users = users;
        return users;
      })
      .catch(error => {
        appState.usersPromise = null;
        throw error;
      });
  }

  return appState.usersPromise;
}

function isCurrentUserRoute(userId) {
  const route = getCurrentRoute();
  return route && route.name === 'user' && route.userId === userId;
}

function displayUserProfile(userId, users) {
  const user = users.find(userData => userData._id === userId);

  if (!user) {
    showProfileMessage(
      'Пользователь не найден',
      'Профиль недоступен или больше не существует.',
      true
    );
    return;
  }

  routePlaceholder.classList.add('content__route-hidden');
  profileSection.classList.remove('content__route-hidden');
  placesSection.classList.remove('content__route-hidden');
  renderProfileData(user, user._id === appState.currentUserId);
  renderCards(
    appState.cards.filter(card => card.owner && card.owner._id === userId),
    'У этого пользователя пока нет опубликованных карточек.'
  );
}

function showProfileMessage(title, description, showBackLink) {
  profileSection.classList.add('content__route-hidden');
  placesSection.classList.add('content__route-hidden');
  routePlaceholder.classList.remove('content__route-hidden');
  routeTitle.textContent = title;
  routeDescription.textContent = description;
  routeBackLink.classList.toggle('content__route-hidden', !showBackLink);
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

    updateCurrentUser(updatedData);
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

    const updatedData = await updateProfileAvatar(valueUrlInput);
    updateCurrentUser({ ...updatedData, avatar: valueUrlInput });
    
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
    appState.cards.unshift(response);
    refreshCardsForCurrentRoute();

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

function renderCards(cardsToRender, emptyMessage = '') {
  cardsContainer.innerHTML = '';
  cardsToRender.forEach(card => appendCard(card, appState.currentUserId));
  const showEmptyMessage = Boolean(emptyMessage) && cardsToRender.length === 0;
  emptyCardsMessage.textContent = emptyMessage || '';
  emptyCardsMessage.classList.toggle('places__empty-state_visible', showEmptyMessage);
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

function updateCurrentUser(updatedData) {
  appState.currentUser = { ...appState.currentUser, ...updatedData };

  if (appState.users) {
    const userIndex = appState.users.findIndex(user => user._id === appState.currentUserId);
    if (userIndex !== -1) {
      appState.users[userIndex] = appState.currentUser;
    }
  }
}

function refreshCardsForCurrentRoute() {
  const route = getCurrentRoute();
  if (route && ['feed', 'favorites', 'profile', 'user'].includes(route.name)) {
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
  if (!isCurrentProfile) {
    return;
  }

  popupFormTypeAvatar.reset();
  clearValidation(popupFormTypeAvatar, validationConfig);
  openModal(popupTypeAvatar);
});

// Открытие попапа добавления карточки
function openNewCardModal() {
  popupFormTypeNewCard.reset();
  clearValidation(popupFormTypeNewCard, validationConfig);
  openModal(popupTypeNewCard);
}

profileAddButton.addEventListener('click', openNewCardModal);
feedAddButton.addEventListener('click', openNewCardModal);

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
