import * as THREE from "three";
import { PlayerControls } from "./controls.js";
import { createPlayerModel } from "./player.js";
import { createClouds, updateTerrain, updateInteractiveObjects, findNearestInteractiveObject } from "./worldGeneration.js";

// Simple seeded random number generator
class MathRandom {
  constructor(seed) {
    this.seed = seed;
  }
  
  random() {
    const x = Math.sin(this.seed++) * 10000;
    return x - Math.floor(x);
  }
}

async function main() {
  // Initialize WebsimSocket for multiplayer functionality
  const room = new WebsimSocket();
  await room.initialize();
  
  // Generate a random player name if not available
  const playerInfo = room.peers[room.clientId] || {};
  const playerName = playerInfo.username || `Player${Math.floor(Math.random() * 1000)}`;
  
  // Safe initial position values
  const playerX = (Math.random() * 10) - 5;
  const playerZ = (Math.random() * 10) - 5;

  // Setup Three.js scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB); // Light sky blue background
  
  // Create clouds (no longer creating barriers and trees here)
  createClouds(scene);
  
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('game-container').appendChild(renderer.domElement);
  
  // Object to store other players
  const otherPlayers = {};
  const playerLabels = {};
  const chatMessages = {};
  
  // Create player model
  const playerModel = createPlayerModel(THREE, playerName);
  scene.add(playerModel);
  
  // Initialize player controls
  const playerControls = new PlayerControls(scene, room, {
    renderer: renderer,
    initialPosition: {
      x: playerX,
      y: 0.5,
      z: playerZ
    },
    playerModel: playerModel
  });
  const camera = playerControls.getCamera();

  // Ambient light
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);
  
  // Directional light (sun)
  const dirLight = new THREE.DirectionalLight(0xffffff, 1);
  dirLight.position.set(5, 10, 5);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 50;
  dirLight.shadow.camera.left = -25;
  dirLight.shadow.camera.right = 25;
  dirLight.shadow.camera.top = 25;
  dirLight.shadow.camera.bottom = -25;
  scene.add(dirLight);
  
  // Initialize terrain around player
  updateTerrain(scene, playerModel.position);

  // Create DOM element for player name label
  function createPlayerLabel(playerId, username) {
    const label = document.createElement('div');
    label.className = 'player-name';
    label.textContent = username;
    document.getElementById('game-container').appendChild(label);
    return label;
  }
  
  // Create DOM element for chat message
  function createChatMessage(playerId) {
    const message = document.createElement('div');
    message.className = 'chat-message';
    message.style.display = 'none';
    document.getElementById('game-container').appendChild(message);
    return message;
  }
  
  // Create chat input container
  const chatInputContainer = document.createElement('div');
  chatInputContainer.id = 'chat-input-container';
  const chatInput = document.createElement('input');
  chatInput.id = 'chat-input';
  chatInput.type = 'text';
  chatInput.maxLength = 100;
  chatInput.placeholder = 'Type a message...';
  chatInputContainer.appendChild(chatInput);
  
  // Add close button for chat input
  const closeChat = document.createElement('div');
  closeChat.id = 'close-chat';
  closeChat.innerHTML = '✕';
  chatInputContainer.appendChild(closeChat);
  
  document.getElementById('game-container').appendChild(chatInputContainer);
  
  // Create chat button for all devices
  const chatButton = document.createElement('div');
  chatButton.id = 'chat-button';
  chatButton.innerText = 'CHAT';
  document.getElementById('game-container').appendChild(chatButton);
  
  // Chat event listeners
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && chatInputContainer.style.display !== 'block') {
      e.preventDefault();
      openChatInput();
    } else if (e.key === 'Escape' && chatInputContainer.style.display === 'block') {
      closeChatInput();
    } else if (e.key === 'Enter' && chatInputContainer.style.display === 'block') {
      sendChatMessage();
    }
  });
  
  closeChat.addEventListener('click', () => {
    closeChatInput();
  });
  
  chatButton.addEventListener('click', (e) => {
    e.preventDefault();
    if (chatInputContainer.style.display === 'block') {
      closeChatInput();
    } else {
      openChatInput();
    }
  });
  
  function openChatInput() {
    chatInputContainer.style.display = 'block';
    chatInput.focus();
    
    // Disable player controls while chatting
    if (playerControls) {
      playerControls.enabled = false;
    }
  }
  
  function closeChatInput() {
    chatInputContainer.style.display = 'none';
    chatInput.value = '';
    
    // Re-enable player controls
    if (playerControls) {
      playerControls.enabled = true;
    }
  }
  
  function sendChatMessage() {
    const message = chatInput.value.trim();
    if (message) {
      // Send chat message to all players
      room.updatePresence({
        chat: {
          message: message,
          timestamp: Date.now()
        }
      });
      
      // Show message for local player too
      chatMessages[room.clientId].textContent = message;
      chatMessages[room.clientId].style.display = 'block';
      
      // Hide message after 5 seconds
      setTimeout(() => {
        if (chatMessages[room.clientId]) {
          chatMessages[room.clientId].style.display = 'none';
        }
      }, 5000);
      
      // Clear and close input
      chatInput.value = '';
      closeChatInput();
    }
  }
  
  chatInput.addEventListener('keydown', (e) => {
    e.stopPropagation(); // Prevent movement keys from triggering while typing
    if (e.key === 'Enter') {
      sendChatMessage();
    } else if (e.key === 'Escape') {
      closeChatInput();
    }
  });
  
  // Subscribe to presence updates - handle player joining/leaving and position updates
  room.subscribePresence((presence) => {
    for (const clientId in presence) {
      if (clientId === room.clientId) continue; // Skip self
      
      const playerData = presence[clientId];
      if (!playerData) continue;
      
      // Create new player if needed
      if (!otherPlayers[clientId] && playerData.x !== undefined && playerData.z !== undefined) {
        const peerInfo = room.peers[clientId] || {};
        const peerName = peerInfo.username || `Player${clientId.substring(0, 4)}`;
        
        const playerModel = createPlayerModel(THREE, peerName);
        playerModel.position.set(playerData.x, playerData.y || 0.5, playerData.z);
        if (playerData.rotation !== undefined) {
          playerModel.rotation.y = playerData.rotation;
        }
        scene.add(playerModel);
        otherPlayers[clientId] = playerModel;
        
        // Create name label
        playerLabels[clientId] = createPlayerLabel(clientId, peerName);
        
        // Create chat message element
        chatMessages[clientId] = createChatMessage(clientId);
      }
      
      // Update existing player
      else if (otherPlayers[clientId] && playerData.x !== undefined && playerData.z !== undefined) {
        otherPlayers[clientId].position.set(playerData.x, playerData.y || 0, playerData.z);
        if (playerData.rotation !== undefined) {
          otherPlayers[clientId].rotation.y = playerData.rotation;
        }
        
        // Animate legs if moving
        if (playerData.moving) {
          const leftLeg = otherPlayers[clientId].getObjectByName("leftLeg");
          const rightLeg = otherPlayers[clientId].getObjectByName("rightLeg");
          
          if (leftLeg && rightLeg) {
            const walkSpeed = 5;
            const walkAmplitude = 0.3;
            const animationPhase = performance.now() * 0.01 * walkSpeed; // Use performance.now() for consistent timing
            leftLeg.rotation.x = Math.sin(animationPhase) * walkAmplitude;
            rightLeg.rotation.x = Math.sin(animationPhase + Math.PI) * walkAmplitude;
          }
        } else {
          // Reset legs when standing still
          const leftLeg = otherPlayers[clientId].getObjectByName("leftLeg");
          const rightLeg = otherPlayers[clientId].getObjectByName("rightLeg");
          
          if (leftLeg && rightLeg) {
            leftLeg.rotation.x = 0;
            rightLeg.rotation.x = 0;
          }
        }
        
        // Update chat message if present
        if (playerData.chat && playerData.chat.message) {
          chatMessages[clientId].textContent = playerData.chat.message;
          chatMessages[clientId].style.display = 'block';
          
          // Hide message after 5 seconds
          setTimeout(() => {
            if (chatMessages[clientId]) {
              chatMessages[clientId].style.display = 'none';
            }
          }, 5000);
        }
      }
    }
    
    // Remove disconnected players
    for (const clientId in otherPlayers) {
      if (!presence[clientId]) {
        scene.remove(otherPlayers[clientId]);
        delete otherPlayers[clientId];
        
        if (playerLabels[clientId]) {
          document.getElementById('game-container').removeChild(playerLabels[clientId]);
          delete playerLabels[clientId];
        }
        
        if (chatMessages[clientId]) {
          document.getElementById('game-container').removeChild(chatMessages[clientId]);
          delete chatMessages[clientId];
        }
      }
    }
  });

  // Create a chat message element for local player
  chatMessages[room.clientId] = createChatMessage(room.clientId);

  // Initialize game state
  room.updateRoomState({
    playerInventory: {},
    playerStats: {
      level: 1,
      xp: 0,
      gold: 0
    },
    discoveredAreas: {},
    completedQuests: {}
  });
  
  // Player inventory and stats - sync with room state
  let playerInventory = {};
  let playerStats = {
    level: 1,
    xp: 0,
    gold: 0
  };
  
  room.subscribeRoomState((currentRoomState) => {
    if (currentRoomState.playerInventory) {
      playerInventory = currentRoomState.playerInventory;
    }
    if (currentRoomState.playerStats) {
      playerStats = currentRoomState.playerStats;
    }
  });

  // Create HUD elements for RPG features
  const hudContainer = document.createElement('div');
  hudContainer.style.position = 'fixed';
  hudContainer.style.top = '10px';
  hudContainer.style.left = '10px';
  hudContainer.style.padding = '10px';
  hudContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
  hudContainer.style.color = 'white';
  hudContainer.style.borderRadius = '5px';
  hudContainer.style.fontFamily = 'Arial, sans-serif';
  hudContainer.style.fontSize = '14px';
  hudContainer.style.zIndex = '1000';
  document.body.appendChild(hudContainer);
  
  // Update HUD
  function updateHUD() {
    hudContainer.innerHTML = `
      <div style="margin-bottom: 5px;">Level: ${playerStats.level} | XP: ${playerStats.xp}/100</div>
      <div style="margin-bottom: 5px;">Gold: ${playerStats.gold}</div>
      <div style="margin-bottom: 5px;">Inventory: ${Object.entries(playerInventory).map(([item, count]) => 
        `${item.replace('_', ' ')} (${count})`).join(', ') || 'Empty'}</div>
    `;
  }

  // Create interaction UI elements
  const interactionContainer = document.createElement('div');
  interactionContainer.style.position = 'fixed';
  interactionContainer.style.bottom = '100px';
  interactionContainer.style.left = '50%';
  interactionContainer.style.transform = 'translateX(-50%)';
  interactionContainer.style.padding = '15px';
  interactionContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
  interactionContainer.style.color = 'white';
  interactionContainer.style.borderRadius = '5px';
  interactionContainer.style.fontFamily = 'Arial, sans-serif';
  interactionContainer.style.fontSize = '16px';
  interactionContainer.style.textAlign = 'center';
  interactionContainer.style.zIndex = '1000';
  interactionContainer.style.display = 'none';
  document.body.appendChild(interactionContainer);

  // Create notification system
  const notificationContainer = document.createElement('div');
  notificationContainer.style.position = 'fixed';
  notificationContainer.style.top = '20%';
  notificationContainer.style.left = '50%';
  notificationContainer.style.transform = 'translateX(-50%)';
  notificationContainer.style.padding = '15px';
  notificationContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
  notificationContainer.style.color = 'white';
  notificationContainer.style.borderRadius = '5px';
  notificationContainer.style.fontFamily = 'Arial, sans-serif';
  notificationContainer.style.fontSize = '18px';
  notificationContainer.style.textAlign = 'center';
  notificationContainer.style.zIndex = '2000';
  notificationContainer.style.display = 'none';
  document.body.appendChild(notificationContainer);
  
  // Show a notification
  function showNotification(message, duration = 3000) {
    notificationContainer.textContent = message;
    notificationContainer.style.display = 'block';
    
    setTimeout(() => {
      notificationContainer.style.display = 'none';
    }, duration);
  }

  // Show interaction prompt
  function showInteraction(object) {
    if (!object) {
      interactionContainer.style.display = 'none';
      return;
    }
    
    const interaction = object.userData.interaction;
    let content = `<div style="font-weight: bold; margin-bottom: 5px;">${object.userData.name}</div>`;
    
    if (object.userData.description) {
      content += `<div style="margin-bottom: 10px; font-size: 14px;">${object.userData.description}</div>`;
    }
    
    content += `<div>Press E to interact</div>`;
    
    interactionContainer.innerHTML = content;
    interactionContainer.style.display = 'block';
  }

  // Handle interaction with objects
  function interact(object) {
    if (!object || !object.userData.interaction) return;
    
    const interaction = object.userData.interaction;
    const type = interaction.type;
    
    switch (type) {
      case 'collect':
      case 'harvest':
        // Collect resource
        const resource = interaction.resource || 'unknown';
        const amount = interaction.amount || 1;
        
        // Update inventory
        playerInventory[resource] = (playerInventory[resource] || 0) + amount;
        room.updateRoomState({
          playerInventory: playerInventory
        });
        
        // Show notification
        showNotification(`${interaction.message}: ${amount} ${resource.replace('_', ' ')}`);
        
        // Hide object temporarily (respawn later)
        object.visible = false;
        setTimeout(() => {
          object.visible = true;
        }, interaction.cooldown || 60000);
        break;
        
      case 'talk':
        // Talk to NPC
        const message = interaction.messages[interaction.currentMessage];
        showNotification(`${object.userData.name}: "${message}"`, 5000);
        
        // Cycle to next message
        interaction.currentMessage = (interaction.currentMessage + 1) % interaction.messages.length;
        
        // If NPC has a quest, show it after cycling through dialog
        if (interaction.hasQuest && interaction.currentMessage === 0) {
          setTimeout(() => {
            showNotification(`[NEW QUEST] ${interaction.questDetails.name}: ${interaction.questDetails.description}`, 7000);
          }, 5000);
        }
        break;
        
      case 'loot':
        // Open chest
        if (!interaction.opened) {
          // Animate chest opening
          if (object.userData.lid) {
            object.userData.lid.rotation.x = -Math.PI / 2; // Open lid
          }
          
          // Add rewards to inventory/stats
          let rewardText = "";
          interaction.rewards.forEach(reward => {
            if (reward.type === 'gold') {
              playerStats.gold += reward.amount;
              rewardText += `${reward.amount} gold, `;
            } else if (reward.type === 'commonItem' || reward.type === 'epicItem') {
              const itemName = reward.type === 'epicItem' ? 
                ['Epic Sword', 'Magic Amulet', 'Dragon Scale', 'Enchanted Bow', 'Mystic Orb'][reward.id % 5] : 
                ['Healing Potion', 'Iron Dagger', 'Leather Boots', 'Shield', 'Silver Ring'][reward.id % 5];
              
              playerInventory[itemName.toLowerCase().replace(' ', '_')] = 
                (playerInventory[itemName.toLowerCase().replace(' ', '_')] || 0) + 1;
              
              rewardText += `${reward.type === 'epicItem' ? '⭐' : ''} ${itemName}, `;
            }
          });
          
          // Update room state
          room.updateRoomState({
            playerInventory: playerInventory,
            playerStats: playerStats
          });
          
          // Show notification
          showNotification(`${interaction.message} Found: ${rewardText.slice(0, -2)}`, 5000);
          
          // Mark as opened
          interaction.opened = true;
          
          // Respawn the chest contents after cooldown
          setTimeout(() => {
            if (object.userData.lid) {
              object.userData.lid.rotation.x = 0; // Close lid
            }
            interaction.opened = false;
          }, interaction.cooldown || 300000);
        }
        break;
        
      case 'portal':
        // Confirm portal use
        if (confirm(interaction.message)) {
          // Teleport player
          if (playerModel) {
            playerModel.position.set(
              interaction.destination.x,
              interaction.destination.y,
              interaction.destination.z
            );
            
            // Update presence
            room.updatePresence({
              x: interaction.destination.x,
              y: interaction.destination.y,
              z: interaction.destination.z,
              rotation: playerModel.rotation.y,
              moving: false
            });
            
            showNotification("You have been teleported!");
          }
        }
        break;
        
      case 'discover':
        // Special area discovery
        if (!interaction.discovered) {
          // Add XP reward
          playerStats.xp += interaction.rewards.xp;
          
          // Level up if enough XP
          if (playerStats.xp >= 100) {
            playerStats.level += 1;
            playerStats.xp -= 100;
            showNotification("🎉 LEVEL UP! 🎉", 5000);
          }
          
          // Update room state
          room.updateRoomState({
            playerStats: playerStats,
            discoveredAreas: {
              ...room.roomState.discoveredAreas,
              [object.userData.name]: true
            }
          });
          
          // Show notification
          showNotification(`${interaction.message}: ${interaction.description}`, 7000);
          
          // Mark as discovered
          interaction.discovered = true;
        } else {
          // Already discovered
          showNotification(`You have already discovered ${object.userData.name}`);
        }
        break;
        
      case 'quest':
        // Quest interaction
        if (!interaction.completed) {
          // Show quest details
          showNotification(`Quest: ${object.userData.name} - ${interaction.description}`, 7000);
          
          // In a real game, you would track quest progress here
          // For now, we'll just complete the quest immediately for demo purposes
          setTimeout(() => {
            playerStats.xp += interaction.reward.amount || 50;
            
            // Level up if enough XP
            if (playerStats.xp >= 100) {
              playerStats.level += 1;
              playerStats.xp -= 100;
              showNotification("🎉 LEVEL UP! 🎉", 5000);
            }
            
            if (interaction.reward.type === 'gold') {
              playerStats.gold += interaction.reward.amount;
            } else if (interaction.reward.type === 'epicItem') {
              const itemName = ['Epic Sword', 'Magic Amulet', 'Dragon Scale', 'Enchanted Bow', 'Mystic Orb'][interaction.reward.itemId % 5];
              playerInventory[itemName.toLowerCase().replace(' ', '_')] = 
                (playerInventory[itemName.toLowerCase().replace(' ', '_')] || 0) + 1;
            }
            
            // Update room state
            room.updateRoomState({
              playerInventory: playerInventory,
              playerStats: playerStats,
              completedQuests: {
                ...room.roomState.completedQuests,
                [object.userData.name]: true
              }
            });
            
            showNotification(`Quest completed! Received: ${interaction.reward.amount} ${interaction.reward.type}`, 5000);
            
            // Mark as completed
            interaction.completed = true;
          }, 10000);
        } else {
          showNotification("You have already completed this quest.");
        }
        break;
    }
    
    // Update HUD after interaction
    updateHUD();
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === '/' && chatInputContainer.style.display !== 'block') {
      e.preventDefault();
      openChatInput();
    } else if (e.key === 'Escape' && chatInputContainer.style.display === 'block') {
      closeChatInput();
    } else if (e.key === 'Enter' && chatInputContainer.style.display === 'block') {
      sendChatMessage();
    }
    
    // E key for interaction
    if (e.key.toLowerCase() === 'e' && playerControls.enabled) {
      const nearestObject = findNearestInteractiveObject(scene, playerModel.position);
      if (nearestObject) {
        interact(nearestObject);
      }
    }
    
    // I key for inventory
    if (e.key.toLowerCase() === 'i') {
      // Toggle HUD visibility
      hudContainer.style.display = hudContainer.style.display === 'none' ? 'block' : 'none';
    }
  });

  // Animation loop
  let lastTime = performance.now();
  
  function animate() {
    const now = performance.now();
    const deltaTime = (now - lastTime) / 16.67; // Normalize to ~60fps
    lastTime = now;
    
    requestAnimationFrame(animate);
    playerControls.update();
    
    // Update terrain based on player position
    updateTerrain(scene, playerModel.position);
    
    // Update interactive objects animations
    updateInteractiveObjects(scene, deltaTime);
    
    // Check for nearby interactive objects
    const nearestObject = findNearestInteractiveObject(scene, playerModel.position);
    showInteraction(nearestObject);
    
    // Update HUD periodically
    if (Math.floor(now / 1000) % 5 === 0) {
      updateHUD();
    }
    
    // Update name labels and chat messages for all players
    for (const clientId in otherPlayers) {
      if (playerLabels[clientId] && otherPlayers[clientId]) {
        const screenPosition = getScreenPosition(otherPlayers[clientId].position, camera, renderer);
        if (screenPosition) {
          playerLabels[clientId].style.left = `${screenPosition.x}px`;
          playerLabels[clientId].style.top = `${screenPosition.y - 20}px`;
          playerLabels[clientId].style.display = screenPosition.visible ? 'block' : 'none';
          
          // Position chat message above name label
          if (chatMessages[clientId]) {
            chatMessages[clientId].style.left = `${screenPosition.x}px`;
            chatMessages[clientId].style.top = `${screenPosition.y - 45}px`;
            // Only show if visible and has content
            if (chatMessages[clientId].textContent && screenPosition.visible) {
              chatMessages[clientId].style.display = 'block';
            }
          }
        } else {
          playerLabels[clientId].style.display = 'none';
          if (chatMessages[clientId]) {
            chatMessages[clientId].style.display = 'none';
          }
        }
      }
    }
    
    // Update local player's chat message position
    if (chatMessages[room.clientId] && playerModel) {
      const screenPosition = getScreenPosition(playerModel.position, camera, renderer);
      if (screenPosition && chatMessages[room.clientId].textContent) {
        chatMessages[room.clientId].style.left = `${screenPosition.x}px`;
        chatMessages[room.clientId].style.top = `${screenPosition.y - 45}px`;
        chatMessages[room.clientId].style.display = screenPosition.visible ? 'block' : 'none';
      } else {
        chatMessages[room.clientId].style.display = 'none';
      }
    }
    
    renderer.render(scene, camera);
  }
  
  // Helper function to convert 3D position to screen coordinates
  function getScreenPosition(position, camera, renderer) {
    const vector = new THREE.Vector3();
    const widthHalf = renderer.domElement.width / 2;
    const heightHalf = renderer.domElement.height / 2;
    
    // Get the position adjusted to account for player height
    vector.copy(position);
    vector.y += 1.5; // Position above the player's head
    
    // Project to screen space
    vector.project(camera);
    
    // Calculate whether object is in front of the camera
    const isInFront = vector.z < 1;
    
    // Convert to screen coordinates
    return {
      x: (vector.x * widthHalf) + widthHalf,
      y: -(vector.y * heightHalf) + heightHalf,
      visible: isInFront
    };
  }

  // Initialize HUD
  updateHUD();
  
  animate();
}

main();