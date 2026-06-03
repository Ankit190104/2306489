const fs = require('fs');

async function testFetch() {
  try {
    const url = 'http://4.224.186.213/evaluation-service/notifications?limit=5';
    console.log('Fetching from:', url);
    const response = await fetch(url);
    const data = await response.json();
    fs.writeFileSync('sample_data.json', JSON.stringify(data, null, 2));
    console.log('Successfully wrote response to sample_data.json');
  } catch (error) {
    console.error('Error fetching data:', error);
  }
}

testFetch();
