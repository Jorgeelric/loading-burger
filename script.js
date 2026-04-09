const cartTrigger = document.querySelector('.cart-trigger');
const cartOverlay = document.getElementById('cartOverlay');
const closeCartBtn = document.getElementById('closeCart');
const backToCartBtn = document.getElementById('backToCart');
const checkoutBtn = document.getElementById('checkoutBtn');
const cartItemsContainer = document.getElementById('cartItems');
const cartTotal = document.getElementById('cartTotal');
const cartCount = document.querySelector('.cart-count');
const cartView = document.getElementById('cartView');
const checkoutView = document.getElementById('checkoutView');
const paymentOptions = document.getElementById('paymentOptions');
const pixInfo = document.getElementById('pixInfo');
const checkoutForm = document.getElementById('checkoutForm');
const orderStatusOverlay = document.getElementById('orderStatusOverlay');
const orderStatusTimeline = document.getElementById('orderStatusTimeline');
const orderStatusMessage = document.getElementById('orderStatusMessage');
const closeOrderStatusBtn = document.getElementById('closeOrderStatus');
const backHomeBtn = document.getElementById('backHomeBtn');
const toast = document.querySelector('.toast');
const addButtons = document.querySelectorAll('.btn-add');

const cart = [];
let selectedPayment = '';
let currentOrderState = null;
let orderProgressTimeouts = [];

const orderStatusSteps = [
  { label: 'Pedido recebido', detail: 'Confirmamos seu pedido.' },
  { label: 'Em preparo', detail: 'Seu hambúrguer está sendo preparado.' },
  { label: 'Saiu para entrega', detail: 'O entregador já está a caminho.' },
  { label: 'Entregue', detail: 'Aproveite seu pedido!' }
];

const formatPrice = value => {
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
};

const showToast = message => {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(showToast.hideTimeout);
  showToast.hideTimeout = window.setTimeout(() => {
    toast.classList.remove('visible');
  }, 2400);
};

const findItem = name => cart.find(item => item.name === name);

const updateCartBadge = () => {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCount.textContent = totalItems;
};

const updateCartTotal = () => {
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  cartTotal.textContent = formatPrice(total);
};

const renderCart = () => {
  cartItemsContainer.innerHTML = '';
  if (!cart.length) {
    cartItemsContainer.innerHTML = '<p class="cart-empty">Seu carrinho está vazio.</p>';
    checkoutBtn.disabled = true;
    return;
  }

  checkoutBtn.disabled = false;
  cart.forEach(item => {
    const itemElement = document.createElement('div');
    itemElement.className = 'cart-item';
    itemElement.innerHTML = `
      <div class="cart-item-details">
        <strong>${item.name}</strong>
        <span class="cart-item-quantity">Quantidade: <strong>${item.quantity}</strong></span>
        <span>Preço unitário: ${formatPrice(item.price)}</span>
      </div>
      <div class="cart-item-actions">
        <span>${formatPrice(item.price * item.quantity)}</span>
        <button type="button" class="btn btn-secondary remove-item" data-name="${item.name}">Remover</button>
      </div>
    `;

    cartItemsContainer.appendChild(itemElement);
  });

  const removeButtons = cartItemsContainer.querySelectorAll('.remove-item');
  removeButtons.forEach(button => {
    button.addEventListener('click', () => {
      const itemName = button.dataset.name;
      const itemIndex = cart.findIndex(item => item.name === itemName);
      if (itemIndex >= 0) {
        cart.splice(itemIndex, 1);
        updateCart();
        showToast(`${itemName} removido do carrinho.`);
      }
    });
  });
};

const updateCart = () => {
  updateCartBadge();
  updateCartTotal();
  renderCart();
};

const openCart = () => {
  cartOverlay.classList.add('active');
  cartOverlay.setAttribute('aria-hidden', 'false');
  cartView.classList.add('active');
  checkoutView.classList.remove('active');
};

const closeCart = () => {
  cartOverlay.classList.remove('active');
  cartOverlay.setAttribute('aria-hidden', 'true');
};

const setPayment = payment => {
  selectedPayment = payment;
  paymentOptions.querySelectorAll('.payment-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.payment === payment);
  });

  const paymentDetails = document.getElementById('paymentDetails');
  paymentDetails.innerHTML = '';

  if (payment === 'cartao-credito' || payment === 'cartao-debito') {
    const tipoCartao = payment === 'cartao-credito' ? 'Crédito' : 'Débito';
    paymentDetails.innerHTML = `
      <div class="payment-section active" id="cardPaymentSection">
        <div class="card-payment-container">
          <div class="card-visual" id="cardVisual">
            <div class="card-header">
              <div class="card-chip"></div>
              <div class="card-logo">LOADING BURGER</div>
            </div>
            <div class="card-number" id="cardNumberDisplay">•••• •••• •••• ••••</div>
            <div class="card-footer">
              <div class="card-holder">
                <div class="card-label">Titular</div>
                <div class="card-name" id="cardNameDisplay">SEU NOME</div>
              </div>
              <div class="card-expiry">
                <div class="card-label">Válido Até</div>
                <div class="card-expiry-value" id="cardExpiryDisplay">MM/AA</div>
              </div>
            </div>
          </div>
          <div class="card-form-container">
            <div class="form-group full-width">
              <span>Nome no cartão</span>
              <input type="text" id="cardName" placeholder="Como aparece no cartão" maxlength="26" />
            </div>
            <div class="form-group full-width">
              <span>Número do cartão</span>
              <input type="text" id="cardNumber" placeholder="0000 0000 0000 0000" maxlength="19" />
            </div>
            <div class="card-input-row">
              <div class="form-group">
                <span>Data de validade</span>
                <input type="text" id="cardExpiry" placeholder="MM/AA" maxlength="5" />
              </div>
              <div class="form-group">
                <span>CVV</span>
                <input type="text" id="cardCVV" placeholder="000" maxlength="4" />
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    setupCardPayment();
  } else if (payment === 'pix') {
    const pixCode = generatePixCode();
    const pixInfo = document.getElementById('pixInfo');
    pixInfo.textContent = '';
    
    paymentDetails.innerHTML = `
      <div class="payment-section active" id="pixPaymentSection">
        <div class="pix-container">
          <div class="qr-code-box">
            <div class="qr-code-visual">
              <div class="qr-pattern" id="qrPattern"></div>
            </div>
            <div class="pix-code-section">
              <p class="pix-instruction">Escaneie o QR Code com seu banco</p>
              <div class="pix-code-container">
                <div class="pix-code" id="pixCodeDisplay">${pixCode}</div>
                <button type="button" class="copy-pix-btn" id="copyPixBtn">Copiar</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    setupPixPayment(pixCode);
  }
};

const generatePixCode = () => {
  const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let codigo = '';
  for (let i = 0; i < 32; i++) {
    codigo += caracteres.charAt(Math.floor(Math.random() * caracteres.length));
  }
  return codigo;
};

const setupCardPayment = () => {
  const cardNameInput = document.getElementById('cardName');
  const cardNumberInput = document.getElementById('cardNumber');
  const cardExpiryInput = document.getElementById('cardExpiry');
  const cardCVVInput = document.getElementById('cardCVV');

  const cardNameDisplay = document.getElementById('cardNameDisplay');
  const cardNumberDisplay = document.getElementById('cardNumberDisplay');
  const cardExpiryDisplay = document.getElementById('cardExpiryDisplay');

  cardNameInput.addEventListener('input', e => {
    cardNameDisplay.textContent = e.target.value.toUpperCase() || 'SEU NOME';
  });

  cardNumberInput.addEventListener('input', e => {
    let value = e.target.value.replace(/\s/g, '');
    if (!/^\d*$/.test(value)) {
      e.target.value = cardNumberInput.getAttribute('data-prev') || '';
      return;
    }
    let formatted = value.replace(/(\d{4})/g, '$1 ').trim();
    e.target.value = formatted;
    cardNumberInput.setAttribute('data-prev', formatted);
    cardNumberDisplay.textContent = formatted || '•••• •••• •••• ••••';
  });

  cardExpiryInput.addEventListener('input', e => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length >= 2) {
      value = value.slice(0, 2) + '/' + value.slice(2, 4);
    }
    e.target.value = value;
    cardExpiryDisplay.textContent = value || 'MM/AA';
  });

  cardCVVInput.addEventListener('input', e => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
  });
};

const setupPixPayment = pixCode => {
  const copyBtn = document.getElementById('copyPixBtn');
  const pixCodeDisplay = document.getElementById('pixCodeDisplay');
  const qrCodeVisual = document.querySelector('.qr-code-visual');

  // Gerar QR Code real
  if (typeof QRCode !== 'undefined' && qrCodeVisual) {
    qrCodeVisual.innerHTML = '';
    try {
      new QRCode(qrCodeVisual, {
        text: pixCode,
        width: 200,
        height: 200,
        colorDark: '#F5F5F5',
        colorLight: 'rgba(18, 18, 18, 0.95)',
        correctLevel: QRCode.CorrectLevel.H
      });
    } catch (e) {
      console.log('QR Code gerado como fallback');
    }
  }

  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(pixCode).then(() => {
      copyBtn.classList.add('copied');
      copyBtn.textContent = 'Copiado!';
      setTimeout(() => {
        copyBtn.classList.remove('copied');
        copyBtn.textContent = 'Copiar';
      }, 2500);
      showToast('Código PIX copiado!');
    }).catch(() => {
      showToast('Erro ao copiar código.');
    });
  });
};

const validateForm = () => {
  const formData = new FormData(checkoutForm);
  const requiredFields = ['nome', 'sobrenome', 'email', 'endereco'];
  for (const field of requiredFields) {
    if (!formData.get(field).trim()) {
      return false;
    }
  }

  const email = formData.get('email').trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    return false;
  }

  if (!selectedPayment) {
    return false;
  }

  if (selectedPayment === 'cartao-credito' || selectedPayment === 'cartao-debito') {
    const cardName = document.getElementById('cardName');
    const cardNumber = document.getElementById('cardNumber');
    const cardExpiry = document.getElementById('cardExpiry');
    const cardCVV = document.getElementById('cardCVV');

    if (!cardName || !cardName.value.trim()) return false;
    if (!cardNumber || cardNumber.value.replace(/\s/g, '').length < 16) return false;
    if (!cardExpiry || cardExpiry.value.length < 5) return false;
    if (!cardCVV || cardCVV.value.length < 3) return false;
  }

  return true;
};

const handleCheckout = () => {
  if (!cart.length) {
    showToast('Adicione pelo menos um item antes de finalizar.');
    return;
  }

  cartView.classList.remove('active');
  checkoutView.classList.add('active');
  document.getElementById('paymentDetails').innerHTML = '';
  selectedPayment = '';
};

const createOrderObject = () => {
  const formData = new FormData(checkoutForm);
  return {
    nome: formData.get('nome').trim(),
    sobrenome: formData.get('sobrenome').trim(),
    email: formData.get('email').trim(),
    endereco: formData.get('endereco').trim(),
    itens: cart.map(item => ({ name: item.name, quantidade: item.quantity, preco: item.price })),
    total: cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    pagamento: selectedPayment,
    status: 'received',
    criadoEm: new Date().toISOString()
  };
};

const processPayment = order => {
  return new Promise(resolve => {
    showToast('Processando pagamento...');
    setTimeout(() => {
      const isValid = validatePayment(order);
      order.validated = isValid;
      resolve(order);
    }, 900);
  });
};

const validatePayment = order => {
  if (!order.pagamento) return false;
  if (['cartao-credito', 'cartao-debito', 'pix'].includes(order.pagamento)) {
    return true;
  }
  return false;
};

const saveOrderState = state => {
  localStorage.setItem('loadingBurgerOrder', JSON.stringify(state));
};

const clearStoredOrder = () => {
  localStorage.removeItem('loadingBurgerOrder');
  currentOrderState = null;
};

const renderOrderTimeline = currentStep => {
  if (!orderStatusTimeline) return;
  orderStatusTimeline.innerHTML = orderStatusSteps.map((step, index) => `
    <div class="status-step ${index < currentStep ? 'completed' : index === currentStep ? 'active' : 'pending'}">
      <span class="step-marker">${index + 1}</span>
      <div class="step-content">
        <p class="step-title">${step.label}</p>
        <p class="step-subtitle">${step.detail}</p>
      </div>
    </div>
  `).join('');
};

const updateOrderStatus = currentStep => {
  if (!orderStatusMessage) return;
  orderStatusMessage.textContent = currentStep === 3
    ? 'Pedido entregue! Aproveite seu hambúrguer.'
    : 'Seu pedido está sendo preparado 🍔';
  renderOrderTimeline(currentStep);
};

const showOrderStatusModal = state => {
  currentOrderState = state;
  orderStatusOverlay.classList.add('active');
  orderStatusOverlay.setAttribute('aria-hidden', 'false');
  updateOrderStatus(state.currentStep);
  scheduleOrderProgress(state);
};

const closeOrderStatus = () => {
  orderStatusOverlay.classList.remove('active');
  orderStatusOverlay.setAttribute('aria-hidden', 'true');
};

const scheduleOrderProgress = state => {
  orderProgressTimeouts.forEach(clearTimeout);
  orderProgressTimeouts = [];
  const startStep = state.currentStep || 0;
  const delays = [0, 3200, 6200, 9200];

  for (let step = startStep; step < orderStatusSteps.length; step += 1) {
    const delay = delays[step] - (delays[startStep] || 0);
    orderProgressTimeouts.push(setTimeout(() => {
      state.currentStep = step;
      state.status = orderStatusSteps[step].label;
      updateOrderStatus(step);
      saveOrderState(state);
      if (step === orderStatusSteps.length - 1) {
        clearStoredOrder();
      }
    }, delay));
  }
};

const loadStoredOrder = () => {
  const stored = localStorage.getItem('loadingBurgerOrder');
  if (!stored) return;

  try {
    const state = JSON.parse(stored);
    if (!state || typeof state.currentStep !== 'number') return;
    currentOrderState = state;
    showOrderStatusModal(state);
  } catch (error) {
    clearStoredOrder();
  }
};

const confirmOrder = async event => {
  event.preventDefault();
  if (!validateForm()) {
    showToast('Preencha todos os campos corretamente.', 'error');
    return;
  }

  const order = createOrderObject();
  await processPayment(order);
  saveOrderState({ order, currentStep: 0 });
  closeCart();
  checkoutForm.reset();
  cart.length = 0;
  selectedPayment = '';
  document.getElementById('paymentDetails').innerHTML = '';
  updateCart();
  showOrderStatusModal({ order, currentStep: 0 });
};

addButtons.forEach(button => {
  button.addEventListener('click', () => {
    if (button.classList.contains('loading')) return;
    button.classList.add('loading');
    button.disabled = true;

    setTimeout(() => {
      const name = button.dataset.name;
      const price = Number(button.dataset.price || 0);
      if (!name || !price) {
        button.classList.remove('loading');
        button.disabled = false;
        return;
      }

      const item = findItem(name);
      if (item) {
        item.quantity += 1;
      } else {
        cart.push({ name, price, quantity: 1 });
      }

      updateCart();
      showToast(`${name} adicionado ao carrinho.`);
      button.classList.remove('loading');
      button.disabled = false;
    }, 450);
  });
});

cartTrigger.addEventListener('click', openCart);
closeCartBtn.addEventListener('click', closeCart);
backToCartBtn.addEventListener('click', () => {
  cartView.classList.add('active');
  checkoutView.classList.remove('active');
  document.getElementById('paymentDetails').innerHTML = '';
  selectedPayment = '';
});
checkoutBtn.addEventListener('click', handleCheckout);

paymentOptions.addEventListener('click', event => {
  const card = event.target.closest('.payment-card');
  if (!card) return;
  setPayment(card.dataset.payment);
});

checkoutForm.addEventListener('submit', confirmOrder);

closeOrderStatusBtn.addEventListener('click', closeOrderStatus);
backHomeBtn.addEventListener('click', () => {
  closeOrderStatus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

cartOverlay.addEventListener('click', event => {
  if (event.target === cartOverlay) {
    closeCart();
  }
});

window.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (cartOverlay.classList.contains('active')) {
      closeCart();
    }
    if (orderStatusOverlay.classList.contains('active')) {
      closeOrderStatus();
    }
  }
});

updateCart();
loadStoredOrder();
