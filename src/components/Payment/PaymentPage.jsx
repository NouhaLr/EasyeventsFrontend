import React, { useState } from 'react';
import './PaymentPage.css';

function PaymentPage({ 
  event, 
  ticketType, 
  quantity, 
  totalPrice, 
  fullName, 
  onPaymentSuccess, 
  onPaymentCancel 
}) {
  const [cardData, setCardData] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
    bank: ''
  });
  const [billingAddress, setBillingAddress] = useState({
    street: '',
    city: '',
    postalCode: '',
    country: 'Tunisia'
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [errors, setErrors] = useState({});
  const [currentStep, setCurrentStep] = useState(1);

  const tunisianBanks = [
    'Banque de Tunisie',
    'Banque Internationale Arabe de Tunisie (BIAT)',
    'Banque Nationale Agricole (BNA)',
    'Banque de l\'Habitat (BH)',
    'Banque Tunisienne de Solidarité (BTS)',
    'Attijari Bank',
    'Amen Bank',
    'Banque Zitouna',
    'Union Internationale de Banques (UIB)',
    'Qatar National Bank (QNB)',
    'Arab Tunisian Bank (ATB)',
    'Stusid Bank',
    'Banque Tuniso-Koweitienne (BTK)',
    'Citi Bank Tunisia',
    'Société Tunisienne de Banque (STB)'
  ];

  const validateCardNumber = (number) => {
    // Remove spaces and check if it's a valid Tunisian card format
    const cleanNumber = number.replace(/\s/g, '');
    return /^[0-9]{16}$/.test(cleanNumber);
  };

  const validateExpiryDate = (date) => {
    const [month, year] = date.split('/');
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear() % 100;
    const currentMonth = currentDate.getMonth() + 1;
    
    const expMonth = parseInt(month);
    const expYear = parseInt(year);
    
    if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
      return false;
    }
    return /^(0[1-9]|1[0-2])\/\d{2}$/.test(date);
  };

  const validateForm = () => {
    const newErrors = {};

    if (!cardData.cardNumber || !validateCardNumber(cardData.cardNumber)) {
      newErrors.cardNumber = 'Please enter a valid 16-digit card number';
    }

    if (!cardData.expiryDate || !validateExpiryDate(cardData.expiryDate)) {
      newErrors.expiryDate = 'Please enter a valid expiry date (MM/YY)';
    }

    if (!cardData.cvv || !/^[0-9]{3,4}$/.test(cardData.cvv)) {
      newErrors.cvv = 'Please enter a valid CVV (3-4 digits)';
    }

    if (!cardData.cardholderName.trim()) {
      newErrors.cardholderName = 'Please enter the cardholder name';
    }

    if (!cardData.bank) {
      newErrors.bank = 'Please select your bank';
    }

    if (currentStep === 2) {
      if (!billingAddress.street.trim()) {
        newErrors.street = 'Please enter your street address';
      }
      if (!billingAddress.city.trim()) {
        newErrors.city = 'Please enter your city';
      }
      if (!billingAddress.postalCode.trim() || !/^[0-9]{4}$/.test(billingAddress.postalCode)) {
        newErrors.postalCode = 'Please enter a valid 4-digit postal code';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const handleCardNumberChange = (e) => {
    const formatted = formatCardNumber(e.target.value);
    setCardData({ ...cardData, cardNumber: formatted });
  };

  const handleExpiryChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length >= 2) {
      value = value.substring(0, 2) + '/' + value.substring(2, 4);
    }
    setCardData({ ...cardData, expiryDate: value });
  };

  const handleNext = () => {
    if (validateForm()) {
      setCurrentStep(2);
    }
  };

  const handlePayment = async () => {
    if (!validateForm()) return;

    setIsProcessing(true);
    
    // Simulate payment processing
    try {
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Simulate payment success (in real app, this would be an API call)
      const paymentResult = {
        transactionId: 'TXN' + Date.now(),
        amount: totalPrice,
        currency: 'TND',
        status: 'success',
        timestamp: new Date().toISOString()
      };

      onPaymentSuccess(paymentResult);
    } catch (error) {
      console.error('Payment failed:', error);
      setErrors({ payment: 'Payment processing failed. Please try again.' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="payment-page">
      <div className="payment-container">
        <div className="payment-header">
          <h2>Secure Payment</h2>
          <div className="payment-summary">
            <h3>{event.name}</h3>
            <p>Ticket Type: {ticketType.toUpperCase()}</p>
            <p>Quantity: {quantity}</p>
            <p><strong>Total: {totalPrice} DT</strong></p>
          </div>
        </div>

        <div className="payment-steps">
          <div className={`step ${currentStep >= 1 ? 'active' : ''}`}>
            <span>1</span>
            <span>Card Details</span>
          </div>
          <div className={`step ${currentStep >= 2 ? 'active' : ''}`}>
            <span>2</span>
            <span>Billing Address</span>
          </div>
          <div className={`step ${currentStep >= 3 ? 'active' : ''}`}>
            <span>3</span>
            <span>Confirmation</span>
          </div>
        </div>

        {currentStep === 1 && (
          <div className="payment-form">
            <h3>Card Information</h3>
            
            <div className="form-group">
              <label>Card Number</label>
              <input
                type="text"
                placeholder="1234 5678 9012 3456"
                value={cardData.cardNumber}
                onChange={handleCardNumberChange}
                maxLength="19"
                className={errors.cardNumber ? 'error' : ''}
              />
              {errors.cardNumber && <span className="error-text">{errors.cardNumber}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Expiry Date</label>
                <input
                  type="text"
                  placeholder="MM/YY"
                  value={cardData.expiryDate}
                  onChange={handleExpiryChange}
                  maxLength="5"
                  className={errors.expiryDate ? 'error' : ''}
                />
                {errors.expiryDate && <span className="error-text">{errors.expiryDate}</span>}
              </div>

              <div className="form-group">
                <label>CVV</label>
                <input
                  type="text"
                  placeholder="123"
                  value={cardData.cvv}
                  onChange={(e) => setCardData({ ...cardData, cvv: e.target.value.replace(/\D/g, '') })}
                  maxLength="4"
                  className={errors.cvv ? 'error' : ''}
                />
                {errors.cvv && <span className="error-text">{errors.cvv}</span>}
              </div>
            </div>

            <div className="form-group">
              <label>Cardholder Name</label>
              <input
                type="text"
                placeholder="As it appears on the card"
                value={cardData.cardholderName}
                onChange={(e) => setCardData({ ...cardData, cardholderName: e.target.value })}
                className={errors.cardholderName ? 'error' : ''}
              />
              {errors.cardholderName && <span className="error-text">{errors.cardholderName}</span>}
            </div>

            <div className="form-group">
              <label>Bank</label>
              <select
                value={cardData.bank}
                onChange={(e) => setCardData({ ...cardData, bank: e.target.value })}
                className={errors.bank ? 'error' : ''}
              >
                <option value="">Select your bank</option>
                {tunisianBanks.map(bank => (
                  <option key={bank} value={bank}>{bank}</option>
                ))}
              </select>
              {errors.bank && <span className="error-text">{errors.bank}</span>}
            </div>

            <div className="security-info">
              <div className="security-badges">
                <span className="security-badge">🔒 SSL Encrypted</span>
                <span className="security-badge">🛡️ PCI Compliant</span>
                <span className="security-badge">🏦 Tunisian Banks</span>
              </div>
            </div>

            <div className="form-actions">
              <button onClick={onPaymentCancel} className="btn-secondary">Cancel</button>
              <button onClick={handleNext} className="btn-primary">Next</button>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="payment-form">
            <h3>Billing Address</h3>
            
            <div className="form-group">
              <label>Street Address</label>
              <input
                type="text"
                placeholder="123 Main Street"
                value={billingAddress.street}
                onChange={(e) => setBillingAddress({ ...billingAddress, street: e.target.value })}
                className={errors.street ? 'error' : ''}
              />
              {errors.street && <span className="error-text">{errors.street}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>City</label>
                <input
                  type="text"
                  placeholder="Tunis"
                  value={billingAddress.city}
                  onChange={(e) => setBillingAddress({ ...billingAddress, city: e.target.value })}
                  className={errors.city ? 'error' : ''}
                />
                {errors.city && <span className="error-text">{errors.city}</span>}
              </div>

              <div className="form-group">
                <label>Postal Code</label>
                <input
                  type="text"
                  placeholder="1000"
                  value={billingAddress.postalCode}
                  onChange={(e) => setBillingAddress({ ...billingAddress, postalCode: e.target.value.replace(/\D/g, '') })}
                  maxLength="4"
                  className={errors.postalCode ? 'error' : ''}
                />
                {errors.postalCode && <span className="error-text">{errors.postalCode}</span>}
              </div>
            </div>

            <div className="form-group">
              <label>Country</label>
              <input
                type="text"
                value="Tunisia"
                disabled
                className="disabled-input"
              />
            </div>

            <div className="form-actions">
              <button onClick={() => setCurrentStep(1)} className="btn-secondary">Back</button>
              <button onClick={handlePayment} className="btn-primary" disabled={isProcessing}>
                {isProcessing ? 'Processing Payment...' : 'Complete Payment'}
              </button>
            </div>
          </div>
        )}

        {errors.payment && (
          <div className="error-message">
            {errors.payment}
          </div>
        )}
      </div>
    </div>
  );
}

export default PaymentPage;
