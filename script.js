// Main Application Module
const WeatherApp = (() => {
    // DOM Elements
    const elements = {
        cityNameInput: document.getElementById('cityName'),
        temperatureInput: document.getElementById('temperature'),
        conditionSelect: document.getElementById('condition'),
        addCityBtn: document.getElementById('addCityBtn'),
        clearFormBtn: document.getElementById('clearFormBtn'),
        unitToggle: document.getElementById('unitToggle'),
        clearAllBtn: document.getElementById('clearAllBtn'),
        weatherList: document.getElementById('weatherList'),
        cityCount: document.getElementById('cityCount'),
        totalCities: document.getElementById('totalCities'),
        avgTemp: document.getElementById('avgTemp'),
        commonCondition: document.getElementById('commonCondition'),
        currentUnit: document.getElementById('currentUnit'),
        alertContainer: document.getElementById('alertContainer'),
        confirmModal: document.getElementById('confirmModal'),
        modalMessage: document.getElementById('modalMessage'),
        confirmCancel: document.getElementById('confirmCancel'),
        confirmOk: document.getElementById('confirmOk'),
        modalClose: document.querySelector('.modal-close'),
        debugStatus: document.getElementById('debugStatus'),
        storageCount: document.getElementById('storageCount')
    };

    // Weather Data Management
    let allCitiesWeather = [];
    let isCelsius = true;
    const DEBUG_MODE = false;

    // Initialize the application
    function init() {
        loadFromStorage();
        setupEventListeners();
        updateDisplay();
        updateDebugInfo();
        
        if (DEBUG_MODE) {
            console.log('Weather App Initialized');
            console.log('Loaded cities:', allCitiesWeather);
        }
    }

    // Event Listeners Setup
    function setupEventListeners() {
        // Add City Button
        elements.addCityBtn.addEventListener('click', addCity);
        
        // Clear Form Button
        elements.clearFormBtn.addEventListener('click', clearForm);
        
        // Unit Toggle
        elements.unitToggle.addEventListener('change', toggleTemperatureUnit);
        
        // Clear All Button
        elements.clearAllBtn.addEventListener('click', showClearConfirmation);
        
        // Form Inputs (Enter key support)
        elements.cityNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') addCity();
        });
        
        elements.temperatureInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') addCity();
        });
        
        elements.conditionSelect.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') addCity();
        });
        
        // Modal Controls
        elements.confirmCancel.addEventListener('click', hideModal);
        elements.confirmOk.addEventListener('click', clearAllCities);
        elements.modalClose.addEventListener('click', hideModal);
        
        // Close modal when clicking outside
        elements.confirmModal.addEventListener('click', (e) => {
            if (e.target === elements.confirmModal) hideModal();
        });
        
        // Auto-save when inputs change
        elements.cityNameInput.addEventListener('blur', validateInput);
        elements.temperatureInput.addEventListener('blur', validateInput);
        elements.conditionSelect.addEventListener('change', validateInput);
    }

    // Input Validation
    function validateInput() {
        const city = elements.cityNameInput.value.trim();
        const temp = elements.temperatureInput.value;
        const condition = elements.conditionSelect.value;
        
        let isValid = true;
        
        // Validate city name
        if (!city) {
            showError('cityError', 'Please enter a city name');
            isValid = false;
        } else if (city.length > 50) {
            showError('cityError', 'City name too long (max 50 characters)');
            isValid = false;
        } else {
            clearError('cityError');
        }
        
        // Validate temperature
        if (!temp) {
            showError('tempError', 'Please enter a temperature');
            isValid = false;
        } else if (isNaN(temp)) {
            showError('tempError', 'Temperature must be a number');
            isValid = false;
        } else if (parseFloat(temp) < -100 || parseFloat(temp) > 100) {
            showError('tempError', 'Temperature must be between -100 and 100');
            isValid = false;
        } else {
            clearError('tempError');
        }
        
        // Validate condition
        if (!condition) {
            showError('conditionError', 'Please select a weather condition');
            isValid = false;
        } else {
            clearError('conditionError');
        }
        
        return isValid;
    }

    function showError(elementId, message) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = message;
            element.style.display = 'block';
        }
    }

    function clearError(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = '';
            element.style.display = 'none';
        }
    }

    // Add New City
    function addCity() {
        if (!validateInput()) {
            showAlert('Please fix the errors in the form', 'error');
            return;
        }
        
        const city = elements.cityNameInput.value.trim();
        const temp = parseFloat(elements.temperatureInput.value);
        const condition = elements.conditionSelect.value;
        
        // Check for duplicates (optional)
        const isDuplicate = allCitiesWeather.some(cityWeather => 
            cityWeather.city.toLowerCase() === city.toLowerCase()
        );
        
        if (isDuplicate) {
            if (!confirm(`City "${city}" already exists. Do you want to update it?`)) {
                return;
            }
            // Remove existing entry if updating
            allCitiesWeather = allCitiesWeather.filter(cityWeather => 
                cityWeather.city.toLowerCase() !== city.toLowerCase()
            );
        }
        
        const cityWeather = {
            id: Date.now(),
            city: city,
            temperature: temp,
            condition: condition,
            addedDate: new Date().toISOString(),
            isCelsius: isCelsius
        };
        
        allCitiesWeather.push(cityWeather);
        saveToStorage();
        updateDisplay();
        clearForm();
        showAlert(`City "${city}" added successfully!`, 'success');
        
        if (DEBUG_MODE) {
            console.log('Added city:', cityWeather);
        }
    }

    // Clear Form
    function clearForm() {
        elements.cityNameInput.value = '';
        elements.temperatureInput.value = '';
        elements.conditionSelect.value = '';
        clearError('cityError');
        clearError('tempError');
        clearError('conditionError');
        elements.cityNameInput.focus();
    }

    // Temperature Conversion
    function celsiusToFahrenheit(celsius) {
        return (celsius * 9/5) + 32;
    }

    function fahrenheitToCelsius(fahrenheit) {
        return (fahrenheit - 32) * 5/9;
    }

    // Toggle Temperature Unit
    function toggleTemperatureUnit() {
        isCelsius = !isCelsius;
        elements.unitToggle.checked = !isCelsius;
        elements.currentUnit.textContent = isCelsius ? '°C' : '°F';
        
        // Convert all temperatures
        allCitiesWeather.forEach(city => {
            if (city.isCelsius !== isCelsius) {
                if (isCelsius) {
                    // Convert from Fahrenheit to Celsius
                    city.temperature = parseFloat(fahrenheitToCelsius(city.temperature).toFixed(1));
                } else {
                    // Convert from Celsius to Fahrenheit
                    city.temperature = parseFloat(celsiusToFahrenheit(city.temperature).toFixed(1));
                }
                city.isCelsius = isCelsius;
            }
        });
        
        saveToStorage();
        updateDisplay();
        showAlert(`Switched to ${isCelsius ? 'Celsius' : 'Fahrenheit'}`, 'info');
    }

    // Update Display
    function updateDisplay() {
        updateWeatherList();
        updateStats();
        updateCityCount();
        updateDebugInfo();
    }

    function updateWeatherList() {
        elements.weatherList.innerHTML = '';
        
        if (allCitiesWeather.length === 0) {
            elements.weatherList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-cloud-sun"></i>
                    <h3>No cities added yet</h3>
                    <p>Add your first city using the form on the left!</p>
                </div>
            `;
            return;
        }
        
        allCitiesWeather.forEach(city => {
            const weatherCard = createWeatherCard(city);
            elements.weatherList.appendChild(weatherCard);
        });
    }

    function createWeatherCard(city) {
        const card = document.createElement('div');
        card.className = `weather-card ${city.condition.toLowerCase().replace(' ', '-')}`;
        card.dataset.id = city.id;
        
        const conditionIcon = getConditionIcon(city.condition);
        const date = new Date(city.addedDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        card.innerHTML = `
            <div class="city-info">
                <div class="city-name">
                    <i class="fas fa-map-marker-alt"></i>
                    ${city.city}
                </div>
                <div class="weather-details">
                    <div class="temperature">
                        ${city.temperature.toFixed(1)}°${city.isCelsius ? 'C' : 'F'}
                    </div>
                    <div class="condition">
                        <i class="${conditionIcon}"></i>
                        ${city.condition}
                    </div>
                </div>
            </div>
            <div class="weather-meta">
                <div>Added: ${date}</div>
                <div>Unit: ${city.isCelsius ? 'Celsius' : 'Fahrenheit'}</div>
            </div>
        `;
        
        return card;
    }

    function getConditionIcon(condition) {
        const icons = {
            'Sunny': 'fas fa-sun',
            'Partly Cloudy': 'fas fa-cloud-sun',
            'Cloudy': 'fas fa-cloud',
            'Rainy': 'fas fa-cloud-rain',
            'Snowy': 'fas fa-snowflake',
            'Windy': 'fas fa-wind',
            'Foggy': 'fas fa-smog',
            'Stormy': 'fas fa-bolt',
            'Clear': 'fas fa-star'
        };
        return icons[condition] || 'fas fa-cloud';
    }

    function updateStats() {
        elements.totalCities.textContent = allCitiesWeather.length;
        
        if (allCitiesWeather.length === 0) {
            elements.avgTemp.textContent = '0°C';
            elements.commonCondition.textContent = '-';
            return;
        }
        
        // Calculate average temperature
        const avgTemp = allCitiesWeather.reduce((sum, city) => sum + city.temperature, 0) / allCitiesWeather.length;
        elements.avgTemp.textContent = `${avgTemp.toFixed(1)}°${isCelsius ? 'C' : 'F'}`;
        
        // Find most common condition
        const conditionCount = {};
        allCitiesWeather.forEach(city => {
            conditionCount[city.condition] = (conditionCount[city.condition] || 0) + 1;
        });
        
        const mostCommon = Object.keys(conditionCount).reduce((a, b) => 
            conditionCount[a] > conditionCount[b] ? a : b
        );
        elements.commonCondition.textContent = mostCommon;
    }

    function updateCityCount() {
        elements.cityCount.textContent = allCitiesWeather.length;
    }

    // Clear All Cities
    function showClearConfirmation() {
        if (allCitiesWeather.length === 0) {
            showAlert('No cities to clear', 'warning');
            return;
        }
        
        elements.modalMessage.textContent = `Are you sure you want to clear all ${allCitiesWeather.length} cities? This action cannot be undone.`;
        elements.confirmModal.classList.add('show');
    }

    function hideModal() {
        elements.confirmModal.classList.remove('show');
    }

    function clearAllCities() {
        allCitiesWeather = [];
        saveToStorage();
        updateDisplay();
        hideModal();
        showAlert('All cities have been cleared', 'success');
        
        if (DEBUG_MODE) {
            console.log('Cleared all cities');
        }
    }

    // LocalStorage Operations
    function saveToStorage() {
        try {
            localStorage.setItem('weatherDashboardData', JSON.stringify({
                cities: allCitiesWeather,
                isCelsius: isCelsius
            }));
            
            if (DEBUG_MODE) {
                console.log('Saved to localStorage:', {
                    cities: allCitiesWeather,
                    isCelsius: isCelsius
                });
            }
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            showAlert('Error saving data. Data might not persist.', 'error');
        }
    }

    function loadFromStorage() {
        try {
            const savedData = localStorage.getItem('weatherDashboardData');
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                allCitiesWeather = parsedData.cities || [];
                isCelsius = parsedData.isCelsius !== undefined ? parsedData.isCelsius : true;
                elements.unitToggle.checked = !isCelsius;
                elements.currentUnit.textContent = isCelsius ? '°C' : '°F';
                
                if (DEBUG_MODE) {
                    console.log('Loaded from localStorage:', parsedData);
                }
            }
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            showAlert('Error loading saved data', 'error');
            allCitiesWeather = [];
            isCelsius = true;
        }
    }

    // Alert System
    function showAlert(message, type = 'info') {
        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        alert.innerHTML = `
            <i class="fas fa-${getAlertIcon(type)}"></i>
            <span>${message}</span>
        `;
        
        elements.alertContainer.appendChild(alert);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            alert.style.opacity = '0';
            alert.style.transform = 'translateX(100%)';
            setTimeout(() => alert.remove(), 300);
        }, 5000);
    }

    function getAlertIcon(type) {
        const icons = {
            'success': 'check-circle',
            'error': 'exclamation-circle',
            'warning': 'exclamation-triangle',
            'info': 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    // Debug Information
    function updateDebugInfo() {
        elements.debugStatus.textContent = DEBUG_MODE ? 'ON' : 'OFF';
        elements.storageCount.textContent = allCitiesWeather.length;
        
        // Update localStorage size info
        try {
            const data = localStorage.getItem('weatherDashboardData');
            if (data) {
                const size = (data.length * 2) / 1024; // Size in KB
                if (DEBUG_MODE) {
                    console.log(`LocalStorage size: ${size.toFixed(2)} KB`);
                }
            }
        } catch (error) {
            if (DEBUG_MODE) {
                console.error('Error calculating storage size:', error);
            }
        }
    }

    // Public API
    return {
        init: init,
        getCities: () => [...allCitiesWeather],
        addTestCity: (city, temp, condition) => {
            allCitiesWeather.push({
                id: Date.now(),
                city: city,
                temperature: temp,
                condition: condition,
                addedDate: new Date().toISOString(),
                isCelsius: isCelsius
            });
            saveToStorage();
            updateDisplay();
        }
    };
})();

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    WeatherApp.init();
    
    // Add some test data if localStorage is empty (for demo purposes)
    setTimeout(() => {
        const savedData = localStorage.getItem('weatherDashboardData');
        if (!savedData || JSON.parse(savedData).cities.length === 0) {
            if (confirm('Would you like to add some sample cities to get started?')) {
                const sampleCities = [
                    { city: 'New York', temp: 22, condition: 'Sunny' },
                    { city: 'London', temp: 15, condition: 'Cloudy' },
                    { city: 'Tokyo', temp: 18, condition: 'Rainy' },
                    { city: 'Sydney', temp: 25, condition: 'Clear' }
                ];
                
                sampleCities.forEach(city => {
                    WeatherApp.addTestCity(city.city, city.temp, city.condition);
                });
                
                // Show success message
                const alertContainer = document.getElementById('alertContainer');
                if (alertContainer) {
                    const alert = document.createElement('div');
                    alert.className = 'alert alert-success';
                    alert.innerHTML = `
                        <i class="fas fa-check-circle"></i>
                        <span>Added sample cities to get you started!</span>
                    `;
                    alertContainer.appendChild(alert);
                    
                    setTimeout(() => alert.remove(), 5000);
                }
            }
        }
    }, 1000);
});

// Export for debugging in console (optional)
if (typeof window !== 'undefined') {
    window.WeatherApp = WeatherApp;
}