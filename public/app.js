// 1. Configurations
const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzEQCzOxKB5nG_uWr-RAjLH_a8gmWTsa43HR84wg7xXJ4Q1KyGO6f7-uJ5Mjxxb961-/exec";

const firebaseConfig = {
  apiKey: "AIzaSyCjPS6iUCcrLnYLfuwP3kygmdtBAUavnEc",
  authDomain: "login-auth-epid.firebaseapp.com",
  projectId: "login-auth-epid",
  storageBucket: "login-auth-epid.firebasestorage.app",
  messagingSenderId: "739495972168",
  appId: "1:739495972168:web:2102d246e4387d90d5b77d",
  measurementId: "G-GC3P0WGELV"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();

let currentUserProfile = null;

// 2. Helper function to call Apps Script JSON API via fetch
async function callGasApi(action, payload = {}) {
  const response = await fetch(GAS_WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...payload })
  });
  
  const res = await response.json();
  if (res.status === 'error') throw new Error(res.message);
  return res.data;
}

// 3. Initialize Event Listeners After DOM is Ready
$(document).ready(function() {

  // Auth State Observer
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      try {
        const profile = await callGasApi('getUserProfile', { email: user.email });
        onProfileLoaded(profile);
      } catch (err) {
        handleError(err);
      }
    } else {
      showLoginView();
    }
  });

  // Login Form Submission
  $('#login-form').on('submit', function(e) {
    e.preventDefault();
    const email = $('#login-email').val();
    const password = $('#login-password').val();

    $('#login-submit-btn').addClass('loading disabled');
    $('#login-error').hide();

    auth.signInWithEmailAndPassword(email, password)
      .catch((error) => {
        $('#login-submit-btn').removeClass('loading disabled');
        $('#login-error').text(error.message).show();
      });
  });

  // Logout Button Handler
  $('#logout-btn').on('click', () => {
    auth.signOut();
  });

  // Data Form Submission
  $('#data-form').on('submit', async function(e) {
    e.preventDefault();
    $('#save-btn').addClass('loading disabled');

    const formData = {
      title: $('#record-title').val(),
      details: $('#record-details').val()
    };

    try {
      await callGasApi('saveData', { formData, userProfile: currentUserProfile });
      $('#save-btn').removeClass('loading disabled');
      $('#data-form')[0].reset();
      loadTableData();
    } catch (err) {
      handleError(err);
    }
  });

});

// 4. UI Rendering Functions
function onProfileLoaded(profile) {
  currentUserProfile = profile;
  
  $('#user-email-display').text(profile.email);
  $('#user-role-badge').text(profile.role);
  $('#user-info-tag, #logout-btn').show();
  
  $('#login-container').hide();
  $('#login-submit-btn').removeClass('loading disabled');
  $('#dashboard-container').show();

  if (profile.role === 'National Level') {
    $('#banner-title').text('National Level Dashboard');
    $('#banner-desc').text('Full Access: Viewing data across all regions nationwide.');
  } else if (profile.role === 'Regional Level') {
    $('#banner-title').text(`Regional Level Dashboard (${profile.region})`);
    $('#banner-desc').text(`Regional Access: Viewing data restricted to the ${profile.region} region.`);
  } else {
    $('#banner-title').text('User Level Dashboard');
    $('#banner-desc').text('User Access: Viewing only your submitted records.');
  }

  loadTableData();
}

async function loadTableData() {
  $('#table-loader').addClass('active');
  try {
    const records = await callGasApi('getRecords', { userProfile: currentUserProfile });
    renderTable(records);
  } catch (err) {
    handleError(err);
  }
}

function renderTable(records) {
  $('#table-loader').removeClass('active');
  const tbody = $('#table-body');
  tbody.empty();

  if (!records || records.length === 0) {
    tbody.append('<tr><td colspan="6" class="center aligned">No records found.</td></tr>');
    return;
  }

  records.forEach(r => {
    tbody.append(`
      <tr>
        <td><b>${r.id}</b></td>
        <td>${r.timestamp}</td>
        <td>${r.userEmail}</td>
        <td><div class="ui label mini teal">${r.region}</div></td>
        <td>${r.title}</td>
        <td>${r.details}</td>
      </tr>
    `);
  });
}

function showLoginView() {
  $('#dashboard-container, #user-info-tag, #logout-btn').hide();
  $('#login-container').show();
  $('#login-form')[0].reset();
}

function handleError(error) {
  alert('An error occurred: ' + (error.message || error));
  $('#table-loader').removeClass('active');
  $('#save-btn').removeClass('loading disabled');
}