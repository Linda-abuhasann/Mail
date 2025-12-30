document.addEventListener('DOMContentLoaded', function() {

  // Use buttons to toggle between views
  document.querySelector('#inbox').addEventListener('click', () => load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click', () => load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click', () => load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click', compose_email);
  


   document.querySelector('#compose-form').addEventListener('submit', (event) => {
      event.preventDefault();
      send_email();
    });


    load_mailbox('inbox');
  });

let currentMailbox = 'inbox';
function compose_email() {

  // Show compose view and hide other views
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';

  // Clear out composition fields
  document.querySelector('#compose-recipients').value = '';
  document.querySelector('#compose-subject').value = '';
  document.querySelector('#compose-body').value = '';
}

function load_mailbox(mailbox) {
  console.log("load_mailbox called", mailbox);
  currentMailbox = mailbox;
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';
  document.querySelector('#email-view').style.display = 'none';


  const emailsView = document.querySelector('#emails-view');
  emailsView.innerHTML = `<h3>${mailbox.charAt(0).toUpperCase() + mailbox.slice(1)}</h3>`;

 
  fetch(`/emails/${mailbox}`)
    .then(response => response.json())
    .then(emails => {

      emails.forEach(email => {

        const emailDiv = document.createElement('div');
        emailDiv.style.outline = "1px solid black";

        emailDiv.innerHTML = `
          <p><strong>${mailbox === 'sent' ? 'To:' : 'From:'}</strong>
            ${mailbox === 'sent'
              ? email.recipients.join(', ')
              : email.sender}
          </p>
          <p>${email.subject}</p>
          <p>${email.timestamp}</p>
        `;
        emailDiv.style.backgroundColor = email.read ? 'lightgray' : 'white';  
        emailDiv.addEventListener('click', () => {
          view_email(email.id);
        });

        emailsView.append(emailDiv);
        // emailsView.append(document.createElement('hr'));

      });
    });
}


function send_email() {
  fetch('/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      recipients: document.querySelector('#compose-recipients').value,
      subject: document.querySelector('#compose-subject').value,
      body: document.querySelector('#compose-body').value
    })
  })
  .then(response => response.json())
  .then(result => {
    console.log(result);

    if (result.error) {
      alert(result.error);
      return;
    }

    load_mailbox('sent');
  });
}

function view_email(email_id) {

  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'none';
  document.querySelector('#email-view').style.display = 'block';

  const emailView = document.querySelector('#email-view');
  emailView.innerHTML = '';

  fetch(`/emails/${email_id}`)
    .then(response => response.json())
    .then(email => {

      
      emailView.innerHTML = `
        <p><strong>From:</strong> ${email.sender}</p>
        <p><strong>To:</strong> ${email.recipients.join(', ')}</p>
        <p><strong>Subject:</strong> ${email.subject}</p>
        <p><strong>Timestamp:</strong> ${email.timestamp}</p>
        <hr>
        <p>${email.body}</p>
      `;

     
      fetch(`/emails/${email_id}`, {
        method: 'PUT',
        body: JSON.stringify({ read: true })
      });

      
      if (currentMailbox !== 'sent') {
        const archiveButton = document.createElement('button');
        archiveButton.innerText = email.archived ? 'Unarchive' : 'Archive';

        archiveButton.addEventListener('click', () => {
          fetch(`/emails/${email_id}`, {
            method: 'PUT',
            body: JSON.stringify({ archived: !email.archived })
          }).then(() => {
            load_mailbox('inbox');
          });
        });

        emailView.append(document.createElement('br'));
        emailView.append(archiveButton);
        emailView.append(document.createElement('br'));
      }

      
      const replyButton = document.createElement('button');
      replyButton.innerText = 'Reply';

      replyButton.addEventListener('click', () => {
        compose_email();

        document.querySelector('#compose-recipients').value = email.sender;

        document.querySelector('#compose-subject').value =
          email.subject.startsWith('Re:')
            ? email.subject
            : `Re: ${email.subject}`;

        document.querySelector('#compose-body').value =
          `\n\nOn ${email.timestamp} ${email.sender} wrote:\n${email.body}`;
      });

      emailView.append(document.createElement('br'));
      emailView.append(replyButton);
    });
}
