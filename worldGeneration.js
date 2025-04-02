import * as THREE from "three";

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

const CHUNK_SIZE = 50; // Size of each terrain chunk
const RENDER_DISTANCE = 2; // How many chunks to render in each direction
const TERRAIN_TYPES = {
  GRASS: 0,
  FOREST: 1,
  HILLS: 2,
  DESERT: 3,
  MOUNTAINS: 4,
  MAGICAL: 5
};

// Store loaded chunks to avoid recreating them
const loadedChunks = {};
const interactableObjects = {}; // Track interactable objects

// Generate a deterministic terrain type for a chunk based on its coords
function getTerrainTypeForChunk(chunkX, chunkZ) {
  const seed = chunkX * 10000 + chunkZ;
  const rng = new MathRandom(seed);
  const val = rng.random();
  
  if (val < 0.35) return TERRAIN_TYPES.GRASS;
  if (val < 0.55) return TERRAIN_TYPES.FOREST;
  if (val < 0.75) return TERRAIN_TYPES.HILLS;
  if (val < 0.9) return TERRAIN_TYPES.DESERT;
  if (val < 0.97) return TERRAIN_TYPES.MOUNTAINS;
  return TERRAIN_TYPES.MAGICAL;
}

// Create a single terrain chunk
function createTerrainChunk(scene, chunkX, chunkZ) {
  const chunkId = `${chunkX},${chunkZ}`;
  
  // Check if this chunk is already loaded
  if (loadedChunks[chunkId]) {
    return loadedChunks[chunkId];
  }
  
  // Create a new chunk
  const chunkGroup = new THREE.Group();
  chunkGroup.userData.chunkId = chunkId;
  
  // Position the chunk
  const xPos = chunkX * CHUNK_SIZE;
  const zPos = chunkZ * CHUNK_SIZE;
  chunkGroup.position.set(xPos, 0, zPos);
  
  // Determine terrain type for this chunk
  const terrainType = getTerrainTypeForChunk(chunkX, chunkZ);
  
  // Generate terrain features based on type
  generateTerrainFeatures(chunkGroup, terrainType, chunkX, chunkZ);
  
  // Add chunk to scene
  scene.add(chunkGroup);
  
  // Store in loaded chunks
  loadedChunks[chunkId] = chunkGroup;
  
  return chunkGroup;
}

// Generate features for a terrain chunk based on its type
function generateTerrainFeatures(chunkGroup, terrainType, chunkX, chunkZ) {
  // Use chunk coords for consistent seeding
  const seed = chunkX * 10000 + chunkZ;
  const rng = new MathRandom(seed);
  
  // Get terrain materials based on type
  const materials = getTerrainMaterials(terrainType);
  
  // Add ground plane for this chunk
  const groundGeometry = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE);
  const ground = new THREE.Mesh(groundGeometry, materials.ground);
  ground.rotation.x = -Math.PI / 2; // Rotate to horizontal
  ground.position.set(CHUNK_SIZE/2, 0, CHUNK_SIZE/2);
  ground.receiveShadow = true;
  chunkGroup.add(ground);
  
  // Feature counts based on terrain type
  const featureCounts = getFeatureCounts(terrainType);
  
  // Add trees if this is a forest or grass terrain
  if (terrainType === TERRAIN_TYPES.FOREST || terrainType === TERRAIN_TYPES.GRASS) {
    for (let i = 0; i < featureCounts.trees; i++) {
      const tree = createTree(rng, materials);
      
      // Position within chunk
      tree.position.x = rng.random() * CHUNK_SIZE;
      tree.position.z = rng.random() * CHUNK_SIZE;
      
      chunkGroup.add(tree);
    }
  }
  
  // Add rocks/barriers
  for (let i = 0; i < featureCounts.rocks; i++) {
    const rock = createRock(rng, materials);
    
    // Position within chunk
    rock.position.x = rng.random() * CHUNK_SIZE;
    rock.position.z = rng.random() * CHUNK_SIZE;
    
    chunkGroup.add(rock);
  }
  
  // Add hills for hill terrain
  if (terrainType === TERRAIN_TYPES.HILLS) {
    for (let i = 0; i < featureCounts.hills; i++) {
      const hill = createHill(rng, materials);
      
      // Position within chunk
      hill.position.x = rng.random() * CHUNK_SIZE;
      hill.position.z = rng.random() * CHUNK_SIZE;
      
      chunkGroup.add(hill);
    }
  }
  
  // Add cactuses for desert
  if (terrainType === TERRAIN_TYPES.DESERT) {
    for (let i = 0; i < featureCounts.cactuses; i++) {
      const cactus = createCactus(rng, materials);
      
      // Position within chunk
      cactus.position.x = rng.random() * CHUNK_SIZE;
      cactus.position.z = rng.random() * CHUNK_SIZE;
      
      chunkGroup.add(cactus);
    }
  }
  
  // Add mountains for mountain terrain
  if (terrainType === TERRAIN_TYPES.MOUNTAINS) {
    for (let i = 0; i < featureCounts.mountains; i++) {
      const mountain = createMountain(rng, materials);
      
      // Position within chunk
      mountain.position.x = rng.random() * CHUNK_SIZE;
      mountain.position.z = rng.random() * CHUNK_SIZE;
      
      chunkGroup.add(mountain);
    }
  }
  
  // Add magical crystals and structures for magical terrain
  if (terrainType === TERRAIN_TYPES.MAGICAL) {
    for (let i = 0; i < featureCounts.crystals; i++) {
      const crystal = createCrystal(rng, materials);
      
      // Position within chunk
      crystal.position.x = rng.random() * CHUNK_SIZE;
      crystal.position.z = rng.random() * CHUNK_SIZE;
      
      chunkGroup.add(crystal);
    }
    
    // Add a special magical structure
    if (rng.random() > 0.7) {
      const magicalStructure = createMagicalStructure(rng, materials);
      magicalStructure.position.x = (0.3 + rng.random() * 0.4) * CHUNK_SIZE;
      magicalStructure.position.z = (0.3 + rng.random() * 0.4) * CHUNK_SIZE;
      chunkGroup.add(magicalStructure);
    }
  }
  
  // Add NPCs, resource nodes, and interactive elements
  addInteractiveElements(chunkGroup, terrainType, rng, chunkX, chunkZ);
  
  // Add treasure chests (rare)
  if (rng.random() > 0.85) {
    const chest = createTreasureChest(rng, materials);
    chest.position.x = rng.random() * CHUNK_SIZE;
    chest.position.z = rng.random() * CHUNK_SIZE;
    chunkGroup.add(chest);
  }
  
  // Add quest markers (very rare)
  if (rng.random() > 0.95) {
    const questMarker = createQuestMarker(rng);
    questMarker.position.x = rng.random() * CHUNK_SIZE;
    questMarker.position.z = rng.random() * CHUNK_SIZE;
    chunkGroup.add(questMarker);
  }
}

// Get materials based on terrain type
function getTerrainMaterials(terrainType) {
  switch (terrainType) {
    case TERRAIN_TYPES.GRASS:
      return {
        ground: new THREE.MeshStandardMaterial({ 
          color: 0x55aa55, // Grass green
          roughness: 0.8,
          metalness: 0.2
        }),
        trees: [
          new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.9, metalness: 0.1 }),
          new THREE.MeshStandardMaterial({ color: 0x2E8B57, roughness: 0.8, metalness: 0.0 })
        ],
        rocks: new THREE.MeshStandardMaterial({ 
          color: 0x888888,
          roughness: 0.7,
          metalness: 0.2
        })
      };
      
    case TERRAIN_TYPES.FOREST:
      return {
        ground: new THREE.MeshStandardMaterial({ 
          color: 0x336633, // Dark forest green
          roughness: 0.9,
          metalness: 0.1
        }),
        trees: [
          new THREE.MeshStandardMaterial({ color: 0x5D4037, roughness: 0.8, metalness: 0.1 }),
          new THREE.MeshStandardMaterial({ color: 0x006400, roughness: 0.7, metalness: 0.0 })
        ],
        rocks: new THREE.MeshStandardMaterial({ 
          color: 0x777777,
          roughness: 0.8,
          metalness: 0.1
        })
      };
      
    case TERRAIN_TYPES.HILLS:
      return {
        ground: new THREE.MeshStandardMaterial({ 
          color: 0x7cad6b, // Yellowish green
          roughness: 0.8,
          metalness: 0.2
        }),
        hills: new THREE.MeshStandardMaterial({ 
          color: 0x7cad6b, // Match ground
          roughness: 0.8,
          metalness: 0.2
        }),
        rocks: new THREE.MeshStandardMaterial({ 
          color: 0x999999,
          roughness: 0.7,
          metalness: 0.2
        })
      };
      
    case TERRAIN_TYPES.DESERT:
      return {
        ground: new THREE.MeshStandardMaterial({ 
          color: 0xd2b48c, // Sand color
          roughness: 0.9,
          metalness: 0.1
        }),
        cactus: new THREE.MeshStandardMaterial({ 
          color: 0x2f4f2f, // Dark green
          roughness: 0.8,
          metalness: 0.1
        }),
        rocks: new THREE.MeshStandardMaterial({ 
          color: 0xaa8866, // Sandy stone
          roughness: 0.8,
          metalness: 0.1
        })
      };
      
    case TERRAIN_TYPES.MOUNTAINS:
      return {
        ground: new THREE.MeshStandardMaterial({ 
          color: 0x8b8989, // Mountain gray
          roughness: 0.9,
          metalness: 0.2
        }),
        mountains: new THREE.MeshStandardMaterial({ 
          color: 0x6d6a6a, // Darker mountain color
          roughness: 0.9,
          metalness: 0.2
        }),
        rocks: new THREE.MeshStandardMaterial({ 
          color: 0x999999,
          roughness: 0.8,
          metalness: 0.2
        }),
        snow: new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.7,
          metalness: 0.1
        })
      };
      
    case TERRAIN_TYPES.MAGICAL:
      return {
        ground: new THREE.MeshStandardMaterial({ 
          color: 0x7a43b6, // Magical purple ground
          roughness: 0.7,
          metalness: 0.3
        }),
        crystals: new THREE.MeshStandardMaterial({ 
          color: 0x00ffff, // Cyan crystal
          transparent: true,
          opacity: 0.8,
          roughness: 0.2,
          metalness: 0.8,
          emissive: 0x00ffff,
          emissiveIntensity: 0.5
        }),
        magicalStone: new THREE.MeshStandardMaterial({ 
          color: 0x9370db, // Medium purple
          roughness: 0.6,
          metalness: 0.4,
          emissive: 0x7a43b6,
          emissiveIntensity: 0.2
        })
      };
      
    // Default fallback
    default:
      return {
        ground: new THREE.MeshStandardMaterial({ color: 0x55aa55 })
      };
  }
}

// Get feature counts based on terrain type
function getFeatureCounts(terrainType) {
  switch (terrainType) {
    case TERRAIN_TYPES.GRASS:
      return {
        trees: 5,
        rocks: 3
      };
    case TERRAIN_TYPES.FOREST:
      return {
        trees: 15,
        rocks: 5
      };
    case TERRAIN_TYPES.HILLS:
      return {
        hills: 8,
        rocks: 7
      };
    case TERRAIN_TYPES.DESERT:
      return {
        cactuses: 6,
        rocks: 4
      };
    case TERRAIN_TYPES.MOUNTAINS:
      return {
        mountains: 4,
        rocks: 10
      };
    case TERRAIN_TYPES.MAGICAL:
      return {
        crystals: 12,
        rocks: 4
      };
    default:
      return {
        trees: 5,
        rocks: 3
      };
  }
}

// Create a tree
function createTree(rng, materials) {
  const tree = new THREE.Group();
  
  // Create tree trunk
  const trunkHeight = 5 + rng.random() * 7;
  const trunkRadius = 0.3 + rng.random() * 0.3;
  const trunkGeometry = new THREE.CylinderGeometry(trunkRadius * 0.8, trunkRadius * 1.2, trunkHeight, 8);
  const trunk = new THREE.Mesh(trunkGeometry, materials.trees[0]);
  trunk.position.y = trunkHeight / 2;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);
  
  // Determine tree type (pine or broad-leaf)
  const isPine = rng.random() > 0.5;
  
  if (isPine) {
    // Pine tree (multiple cones stacked)
    const layers = 2 + Math.floor(rng.random() * 3);
    const baseRadius = trunkRadius * 6;
    const layerHeight = trunkHeight * 0.4;
    
    for (let j = 0; j < layers; j++) {
      const layerRadius = baseRadius * (1 - j * 0.2);
      const coneGeometry = new THREE.ConeGeometry(layerRadius, layerHeight, 8);
      const cone = new THREE.Mesh(coneGeometry, materials.trees[1]);
      cone.position.y = trunkHeight * 0.5 + j * (layerHeight * 0.6);
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
  } else {
    // Broad-leaf tree (ellipsoid or sphere)
    const leafShape = rng.random() > 0.5 ? 'ellipsoid' : 'sphere';
    const leavesRadius = trunkRadius * (4 + rng.random() * 2);
    
    if (leafShape === 'ellipsoid') {
      // Create ellipsoid using scaled sphere
      const leavesGeometry = new THREE.SphereGeometry(leavesRadius, 8, 8);
      const leaves = new THREE.Mesh(leavesGeometry, materials.trees[1]);
      leaves.position.y = trunkHeight * 0.7;
      leaves.scale.set(1, 1.2 + rng.random() * 0.5, 1);
      leaves.castShadow = true;
      leaves.receiveShadow = true;
      tree.add(leaves);
    } else {
      // Create multiple spheres for a more natural canopy
      const sphereCount = 2 + Math.floor(rng.random() * 3);
      for (let j = 0; j < sphereCount; j++) {
        const sphereSize = leavesRadius * (0.7 + rng.random() * 0.5);
        const leavesGeometry = new THREE.SphereGeometry(sphereSize, 8, 8);
        const leaves = new THREE.Mesh(leavesGeometry, materials.trees[1]);
        leaves.position.y = trunkHeight * 0.7;
        leaves.position.x = (rng.random() - 0.5) * trunkRadius * 2;
        leaves.position.z = (rng.random() - 0.5) * trunkRadius * 2;
        leaves.castShadow = true;
        leaves.receiveShadow = true;
        tree.add(leaves);
      }
    }
  }
  
  // Random rotation
  tree.rotation.y = rng.random() * Math.PI * 2;
  
  // Add custom property for collision detection
  tree.userData.isTree = true;
  tree.userData.isBarrier = true;
  
  return tree;
}

// Create a rock
function createRock(rng, materials) {
  const width = 1 + rng.random() * 3;
  const height = 1 + rng.random() * 3;
  const depth = 1 + rng.random() * 3;
  
  const rockGeometry = new THREE.BoxGeometry(width, height, depth);
  const rock = new THREE.Mesh(rockGeometry, materials.rocks);
  
  rock.position.y = height / 2;
  rock.castShadow = true;
  rock.receiveShadow = true;
  rock.userData.isBarrier = true;
  
  // Add slight rotation for variety
  rock.rotation.y = rng.random() * Math.PI * 2;
  
  return rock;
}

// Create a hill
function createHill(rng, materials) {
  const radius = 5 + rng.random() * 10;
  const height = 3 + rng.random() * 7;
  
  // Use a cone with many segments for a smooth hill
  const hillGeometry = new THREE.ConeGeometry(radius, height, 16);
  const hill = new THREE.Mesh(hillGeometry, materials.hills);
  
  hill.position.y = 0;
  hill.castShadow = true;
  hill.receiveShadow = true;
  hill.userData.isBarrier = true;
  
  return hill;
}

// Create a cactus
function createCactus(rng, materials) {
  const cactus = new THREE.Group();
  
  // Main stem
  const stemHeight = 2 + rng.random() * 3;
  const stemRadius = 0.3 + rng.random() * 0.2;
  const stemGeometry = new THREE.CylinderGeometry(stemRadius, stemRadius * 1.2, stemHeight, 8);
  const stem = new THREE.Mesh(stemGeometry, materials.cactus);
  stem.position.y = stemHeight / 2;
  stem.castShadow = true;
  stem.receiveShadow = true;
  cactus.add(stem);
  
  // Add arms
  const armCount = Math.floor(rng.random() * 3);
  for (let i = 0; i < armCount; i++) {
    const armHeight = 1 + rng.random() * 2;
    const armRadius = stemRadius * 0.7;
    const armGeometry = new THREE.CylinderGeometry(armRadius, armRadius, armHeight, 8);
    const arm = new THREE.Mesh(armGeometry, materials.cactus);
    
    // Position arm on main stem
    const angle = rng.random() * Math.PI * 2;
    const heightOnStem = stemHeight * (0.3 + rng.random() * 0.4);
    
    arm.position.y = heightOnStem;
    arm.position.x = Math.cos(angle) * stemRadius;
    arm.position.z = Math.sin(angle) * stemRadius;
    
    // Rotate arm outward
    arm.rotation.z = Math.PI / 2 - angle;
    
    arm.castShadow = true;
    arm.receiveShadow = true;
    cactus.add(arm);
  }
  
  cactus.userData.isBarrier = true;
  
  return cactus;
}

// Create a mountain
function createMountain(rng, materials) {
  const mountainGroup = new THREE.Group();
  
  // Base size parameters
  const baseRadius = 8 + rng.random() * 15;
  const height = 20 + rng.random() * 30;
  
  // Create mountain with multiple segments for more natural shape
  const segments = 3 + Math.floor(rng.random() * 3);
  let currentHeight = 0;
  
  for (let i = 0; i < segments; i++) {
    const segmentRadius = baseRadius * (1 - (i / segments) * 0.8);
    const segmentHeight = height * (0.7 / segments) * (1 + rng.random() * 0.5);
    
    const coneGeometry = new THREE.ConeGeometry(segmentRadius, segmentHeight, 8);
    const material = i === segments - 1 ? materials.snow : materials.mountains;
    const cone = new THREE.Mesh(coneGeometry, material);
    
    cone.position.y = currentHeight + segmentHeight / 2;
    cone.castShadow = true;
    cone.receiveShadow = true;
    
    mountainGroup.add(cone);
    currentHeight += segmentHeight * 0.85; // Overlap slightly
  }
  
  mountainGroup.userData.isBarrier = true;
  return mountainGroup;
}

// Create a crystal
function createCrystal(rng, materials) {
  const crystalGroup = new THREE.Group();
  
  // Base
  const baseRadius = 0.2 + rng.random() * 0.3;
  const baseHeight = 0.5 + rng.random() * 1;
  
  // Crystal spikes
  const spikes = 3 + Math.floor(rng.random() * 4);
  
  for (let i = 0; i < spikes; i++) {
    const height = 1 + rng.random() * 2;
    const radius = baseRadius * (0.2 + rng.random() * 0.3);
    
    const spikeGeometry = new THREE.ConeGeometry(radius, height, 5);
    const spike = new THREE.Mesh(spikeGeometry, materials.crystals);
    
    // Position and rotate spikes
    const angle = (i / spikes) * Math.PI * 2;
    const distance = baseRadius * (0.5 + rng.random() * 0.5);
    
    spike.position.x = Math.cos(angle) * distance;
    spike.position.z = Math.sin(angle) * distance;
    spike.position.y = baseHeight / 2 + height / 2 - 0.2;
    
    // Tilt the spikes outward
    spike.rotation.x = (rng.random() - 0.5) * 0.5;
    spike.rotation.z = angle + Math.PI + (rng.random() - 0.5) * 0.2;
    
    spike.castShadow = true;
    crystalGroup.add(spike);
  }
  
  // Add emissive light to make it glow
  const light = new THREE.PointLight(0x00ffff, 1, 5);
  light.position.y = 1;
  crystalGroup.add(light);
  
  // Make the crystal interactive
  crystalGroup.userData.isInteractive = true;
  crystalGroup.userData.type = 'crystal';
  crystalGroup.userData.name = `Crystal Formation`;
  crystalGroup.userData.interaction = {
    type: 'collect',
    message: 'Collected magical crystal fragment',
    rewardType: 'crystal',
    amount: 1 + Math.floor(rng.random() * 3),
    cooldown: 120000 // 2 minutes respawn
  };
  
  return crystalGroup;
}

// Create a magical structure
function createMagicalStructure(rng, materials) {
  const structureGroup = new THREE.Group();
  
  // Base platform
  const platformRadius = 5 + rng.random() * 2;
  const platformHeight = 0.5;
  const platformGeometry = new THREE.CylinderGeometry(platformRadius, platformRadius, platformHeight, 16);
  const platform = new THREE.Mesh(platformGeometry, materials.magicalStone);
  platform.position.y = platformHeight / 2;
  platform.receiveShadow = true;
  structureGroup.add(platform);
  
  // Central column
  const columnRadius = 0.8 + rng.random() * 0.4;
  const columnHeight = 4 + rng.random() * 2;
  const columnGeometry = new THREE.CylinderGeometry(columnRadius, columnRadius * 1.2, columnHeight, 8);
  const column = new THREE.Mesh(columnGeometry, materials.magicalStone);
  column.position.y = platformHeight + columnHeight / 2;
  column.castShadow = true;
  structureGroup.add(column);
  
  // Floating crystal
  const crystalSize = 1 + rng.random() * 0.5;
  const crystalGeometry = new THREE.DodecahedronGeometry(crystalSize, 0);
  const crystal = new THREE.Mesh(crystalGeometry, materials.crystals);
  crystal.position.y = platformHeight + columnHeight + crystalSize + 0.5;
  crystal.castShadow = true;
  
  // Make the crystal float and rotate
  crystal.userData.animation = {
    floatY: crystal.position.y,
    rotationSpeed: 0.01,
    floatSpeed: 0.002,
    floatRange: 0.3
  };
  
  structureGroup.add(crystal);
  
  // Add smaller pillars in a circle
  const pillarCount = 4 + Math.floor(rng.random() * 3);
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2;
    const distance = platformRadius * 0.7;
    
    const pillarRadius = 0.4 + rng.random() * 0.2;
    const pillarHeight = 2 + rng.random() * 1.5;
    
    const pillarGeometry = new THREE.CylinderGeometry(pillarRadius, pillarRadius, pillarHeight, 6);
    const pillar = new THREE.Mesh(pillarGeometry, materials.magicalStone);
    
    pillar.position.x = Math.cos(angle) * distance;
    pillar.position.z = Math.sin(angle) * distance;
    pillar.position.y = platformHeight + pillarHeight / 2;
    
    pillar.castShadow = true;
    structureGroup.add(pillar);
    
    // Add small crystal on top of some pillars
    if (rng.random() > 0.5) {
      const smallCrystalSize = 0.3 + rng.random() * 0.2;
      const smallCrystalGeometry = new THREE.DodecahedronGeometry(smallCrystalSize, 0);
      const smallCrystal = new THREE.Mesh(smallCrystalGeometry, materials.crystals);
      
      smallCrystal.position.y = pillarHeight / 2 + smallCrystalSize;
      smallCrystal.castShadow = true;
      
      pillar.add(smallCrystal);
    }
  }
  
  // Add a glow effect
  const light = new THREE.PointLight(0x00ffff, 1.5, 20);
  light.position.y = platformHeight + columnHeight + 1;
  structureGroup.add(light);
  
  // Make structure interactive
  structureGroup.userData.isInteractive = true;
  structureGroup.userData.type = 'magicalStructure';
  structureGroup.userData.name = 'Ancient Magic Portal';
  structureGroup.userData.floatingCrystal = crystal;
  structureGroup.userData.interaction = {
    type: 'portal',
    message: 'Would you like to enter the portal?',
    destination: {
      x: (chunkX + rng.random() * 20 - 10) * CHUNK_SIZE,
      y: 5,
      z: (chunkZ + rng.random() * 20 - 10) * CHUNK_SIZE
    },
    cooldown: 10000 // 10 seconds cooldown
  };
  
  return structureGroup;
}

// Create a treasure chest
function createTreasureChest(rng, materials) {
  const chestGroup = new THREE.Group();
  
  // Create chest base
  const chestWidth = 1;
  const chestHeight = 0.7;
  const chestDepth = 0.7;
  
  // Materials
  const chestMaterial = new THREE.MeshStandardMaterial({
    color: 0x8B4513, // Brown
    roughness: 0.7,
    metalness: 0.3
  });
  
  const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0xD4AF37, // Gold
    roughness: 0.3,
    metalness: 0.8
  });
  
  // Chest body
  const chestGeometry = new THREE.BoxGeometry(chestWidth, chestHeight, chestDepth);
  const chest = new THREE.Mesh(chestGeometry, chestMaterial);
  chest.position.y = chestHeight / 2;
  chest.castShadow = true;
  chest.receiveShadow = true;
  chestGroup.add(chest);
  
  // Chest lid (top)
  const lidGeometry = new THREE.BoxGeometry(chestWidth, chestHeight / 2, chestDepth);
  const lid = new THREE.Mesh(lidGeometry, chestMaterial);
  lid.position.y = chestHeight + chestHeight / 4;
  lid.position.z = -chestDepth / 2 + chestDepth / 4;
  lid.rotation.x = 0; // Closed initially
  lid.castShadow = true;
  lid.receiveShadow = true;
  chestGroup.add(lid);
  
  // Metal decorations
  const edgeGeometry = new THREE.BoxGeometry(chestWidth + 0.1, 0.1, 0.1);
  const edge1 = new THREE.Mesh(edgeGeometry, metalMaterial);
  edge1.position.y = chestHeight;
  edge1.position.z = chestDepth / 2;
  chestGroup.add(edge1);
  
  const edge2 = new THREE.Mesh(edgeGeometry, metalMaterial);
  edge2.position.y = chestHeight;
  edge2.position.z = -chestDepth / 2;
  chestGroup.add(edge2);
  
  // Lock
  const lockGeometry = new THREE.BoxGeometry(0.2, 0.3, 0.2);
  const lock = new THREE.Mesh(lockGeometry, metalMaterial);
  lock.position.y = chestHeight;
  lock.position.z = 0;
  chestGroup.add(lock);
  
  // Make chest interactive
  chestGroup.userData.isInteractive = true;
  chestGroup.userData.type = 'chest';
  chestGroup.userData.name = 'Treasure Chest';
  chestGroup.userData.lid = lid;
  chestGroup.userData.interaction = {
    type: 'loot',
    message: 'Found treasure!',
    rewards: [
      { type: 'gold', amount: 5 + Math.floor(rng.random() * 20) },
      { type: rng.random() > 0.7 ? 'epicItem' : 'commonItem', id: Math.floor(rng.random() * 10) }
    ],
    opened: false,
    cooldown: 300000 // 5 minutes for respawn
  };
  
  return chestGroup;
}

// Create quest marker
function createQuestMarker(rng) {
  const markerGroup = new THREE.Group();
  
  // Create exclamation mark shape
  const baseRadius = 0.1;
  const baseHeight = 1.5;
  
  // Exclamation point stick
  const stickGeometry = new THREE.CylinderGeometry(baseRadius, baseRadius, baseHeight * 0.7, 8);
  const stickMaterial = new THREE.MeshStandardMaterial({
    color: 0xffcc00,
    emissive: 0xffcc00,
    emissiveIntensity: 0.5
  });
  
  const stick = new THREE.Mesh(stickGeometry, stickMaterial);
  stick.position.y = baseHeight * 0.35;
  markerGroup.add(stick);
  
  // Exclamation point dot
  const dotGeometry = new THREE.SphereGeometry(baseRadius * 1.5, 8, 8);
  const dot = new THREE.Mesh(dotGeometry, stickMaterial);
  dot.position.y = baseHeight * 0.85;
  markerGroup.add(dot);
  
  // Glowing effect
  const glowLight = new THREE.PointLight(0xffcc00, 1, 3);
  glowLight.position.y = baseHeight * 0.5;
  markerGroup.add(glowLight);
  
  // Add animation
  markerGroup.userData.animation = {
    rotationSpeed: 0.02,
    floatY: 0,
    floatSpeed: 0.015,
    floatRange: 0.3
  };
  
  // Make quest marker interactive
  markerGroup.userData.isInteractive = true;
  markerGroup.userData.type = 'quest';
  markerGroup.userData.name = 'Quest Giver';
  
  // Randomly select a quest type
  const questTypes = [
    { name: 'Gather Resources', description: 'Collect 5 crystal fragments from the magical area.', reward: 'gold', amount: 50 },
    { name: 'Exploration', description: 'Discover the ancient portal in the magical forest.', reward: 'xp', amount: 100 },
    { name: 'Treasure Hunt', description: 'Find and open 3 treasure chests.', reward: 'epicItem', itemId: 5 }
  ];
  
  const selectedQuest = questTypes[Math.floor(rng.random() * questTypes.length)];
  
  markerGroup.userData.interaction = {
    type: 'quest',
    message: `New Quest: ${selectedQuest.name}`,
    description: selectedQuest.description,
    reward: selectedQuest,
    completed: false,
    cooldown: 0 // No cooldown for quests
  };
  
  return markerGroup;
}

// Add interactive elements to the terrain
function addInteractiveElements(chunkGroup, terrainType, rng, chunkX, chunkZ) {
  // Add NPCs (different by terrain type)
  if (rng.random() > 0.7) {
    const npcCount = 1 + Math.floor(rng.random() * 2);
    for (let i = 0; i < npcCount; i++) {
      const npc = createNPC(terrainType, rng);
      
      // Position within chunk
      npc.position.x = rng.random() * CHUNK_SIZE;
      npc.position.z = rng.random() * CHUNK_SIZE;
      
      chunkGroup.add(npc);
    }
  }
  
  // Add resource nodes based on terrain type
  const resourceCount = 2 + Math.floor(rng.random() * 4);
  for (let i = 0; i < resourceCount; i++) {
    const resourceNode = createResourceNode(terrainType, rng);
    
    // Position within chunk
    resourceNode.position.x = rng.random() * CHUNK_SIZE;
    resourceNode.position.z = rng.random() * CHUNK_SIZE;
    
    chunkGroup.add(resourceNode);
  }
  
  // Add special areas based on terrain (very rare)
  if (rng.random() > 0.95) {
    const specialArea = createSpecialArea(terrainType, rng);
    
    // Position in a suitable spot
    specialArea.position.x = (0.3 + rng.random() * 0.4) * CHUNK_SIZE;
    specialArea.position.z = (0.3 + rng.random() * 0.4) * CHUNK_SIZE;
    
    chunkGroup.add(specialArea);
  }
}

// Create an NPC
function createNPC(terrainType, rng) {
  const npcGroup = new THREE.Group();
  
  // Determine NPC type based on terrain
  let npcType, npcColor, npcName, npcDialog;
  
  switch (terrainType) {
    case TERRAIN_TYPES.GRASS:
      npcType = 'villager';
      npcColor = 0x8B4513; // Brown
      npcName = ['Farmer John', 'Village Emma', 'Guard Tom'][Math.floor(rng.random() * 3)];
      npcDialog = ['Welcome traveler!', 'Beautiful day today.', 'Be careful as you travel.'];
      break;
    case TERRAIN_TYPES.FOREST:
      npcType = 'ranger';
      npcColor = 0x006400; // Dark green
      npcName = ['Ranger Rick', 'Hunter Ellie', 'Druid Oak'][Math.floor(rng.random() * 3)];
      npcDialog = ['The forest holds many secrets.', 'Have you seen any unusual creatures?', 'Nature provides all we need.'];
      break;
    case TERRAIN_TYPES.HILLS:
      npcType = 'miner';
      npcColor = 0x696969; // Gray
      npcName = ['Miner Mike', 'Prospector Pete', 'Gem Hunter Jane'][Math.floor(rng.random() * 3)];
      npcDialog = ['There\'s gold in these hills!', 'Watch your step on the slopes.', 'I\'ve been mining for 20 years.'];
      break;
    case TERRAIN_TYPES.DESERT:
      npcType = 'nomad';
      npcColor = 0xD2B48C; // Tan
      npcName = ['Nomad Nadia', 'Desert Wanderer', 'Oasis Keeper'][Math.floor(rng.random() * 3)];
      npcDialog = ['Water is precious here.', 'The desert nights are cold.', 'Have you seen the ancient ruins?'];
      break;
    case TERRAIN_TYPES.MOUNTAINS:
      npcType = 'mountaineer';
      npcColor = 0x708090; // Slate gray
      npcName = ['Mountaineer Max', 'Summit Seeker', 'Alpine Guide'][Math.floor(rng.random() * 3)];
      npcDialog = ['The view from the peak is worth the climb.', 'Beware of avalanches.', 'I\'ve climbed every mountain in this range.'];
      break;
    case TERRAIN_TYPES.MAGICAL:
      npcType = 'mage';
      npcColor = 0x9370DB; // Medium purple
      npcName = ['Archmage Alara', 'Wizard Wynn', 'Enchanter Elias'][Math.floor(rng.random() * 3)];
      npcDialog = ['The magical energies are strong here.', 'Seek the ancient crystals of power.', 'I study the arcane mysteries of this land.'];
      break;
    default:
      npcType = 'traveler';
      npcColor = 0x4682B4; // Steel blue
      npcName = 'Wanderer';
      npcDialog = ['Hello there!', 'Nice to meet you.', 'Safe travels!'];
  }
  
  // Create NPC model (similar to player but with differences)
  const bodyGeometry = new THREE.BoxGeometry(0.6 * 0.7, 1.5 * 0.7, 0.3 * 0.7);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: npcColor });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.position.y = 1.1 * 0.7;
  body.castShadow = true;
  npcGroup.add(body);
  
  // Head
  const headGeometry = new THREE.BoxGeometry(0.5 * 0.7, 0.5 * 0.7, 0.5 * 0.7);
  const head = new THREE.Mesh(headGeometry, bodyMaterial);
  head.position.y = 1.7 * 0.7;
  head.castShadow = true;
  npcGroup.add(head);
  
  // Eyes
  const eyeGeometry = new THREE.SphereGeometry(0.08 * 0.7, 8, 8);
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const eyePupilMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
  
  // Left eye
  const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  leftEye.position.set(-0.15 * 0.7, 1.7 * 0.7, 0.25 * 0.7);
  npcGroup.add(leftEye);
  
  // Left pupil
  const leftPupil = new THREE.Mesh(new THREE.SphereGeometry(0.04 * 0.7, 8, 8), eyePupilMaterial);
  leftPupil.position.set(0, 0, 0.05 * 0.7);
  leftEye.add(leftPupil);
  
  // Right eye
  const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  rightEye.position.set(0.15 * 0.7, 1.7 * 0.7, 0.25 * 0.7);
  npcGroup.add(rightEye);
  
  // Right pupil
  const rightPupil = new THREE.Mesh(new THREE.SphereGeometry(0.04 * 0.7, 8, 8), eyePupilMaterial);
  rightPupil.position.set(0, 0, 0.05 * 0.7);
  rightEye.add(rightPupil);
  
  // NPC-specific accessories based on type
  if (npcType === 'mage') {
    // Wizard hat
    const hatGeometry = new THREE.ConeGeometry(0.3 * 0.7, 0.7 * 0.7, 8);
    const hatMaterial = new THREE.MeshStandardMaterial({ color: 0x5D4037 });
    const hat = new THREE.Mesh(hatGeometry, hatMaterial);
    hat.position.y = 2.1 * 0.7;
    hat.castShadow = true;
    npcGroup.add(hat);
    
    // Staff
    const staffGeometry = new THREE.CylinderGeometry(0.05 * 0.7, 0.05 * 0.7, 2 * 0.7, 8);
    const staffMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
    const staff = new THREE.Mesh(staffGeometry, staffMaterial);
    staff.position.set(0.4 * 0.7, 1 * 0.7, 0);
    staff.rotation.z = Math.PI * 0.1;
    npcGroup.add(staff);
    
    // Magical orb on staff
    const orbGeometry = new THREE.SphereGeometry(0.15 * 0.7, 8, 8);
    const orbMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x00ffff,
      emissive: 0x00ffff,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.8
    });
    const orb = new THREE.Mesh(orbGeometry, orbMaterial);
    orb.position.y = 1 * 0.7;
    staff.add(orb);
    
    // Add a point light for the orb
    const orbLight = new THREE.PointLight(0x00ffff, 0.7, 3);
    orb.add(orbLight);
  } else if (npcType === 'mountaineer') {
    // Backpack
    const backpackGeometry = new THREE.BoxGeometry(0.4 * 0.7, 0.6 * 0.7, 0.3 * 0.7);
    const backpackMaterial = new THREE.MeshStandardMaterial({ color: 0xA52A2A });
    const backpack = new THREE.Mesh(backpackGeometry, backpackMaterial);
    backpack.position.set(0, 1.1 * 0.7, -0.3 * 0.7);
    npcGroup.add(backpack);
    
    // Ice axe
    const axeHandleGeometry = new THREE.CylinderGeometry(0.03 * 0.7, 0.03 * 0.7, 1 * 0.7, 8);
    const axeHeadGeometry = new THREE.BoxGeometry(0.1 * 0.7, 0.2 * 0.7, 0.05 * 0.7);
    const axeMaterial = new THREE.MeshStandardMaterial({ color: 0x4682B4 });
    
    const axeHandle = new THREE.Mesh(axeHandleGeometry, new THREE.MeshStandardMaterial({ color: 0x8B4513 }));
    const axeHead = new THREE.Mesh(axeHeadGeometry, axeMaterial);
    
    axeHead.position.y = 0.5 * 0.7;
    axeHandle.add(axeHead);
    axeHandle.position.set(0.4 * 0.7, 1 * 0.7, 0);
    axeHandle.rotation.z = Math.PI * 0.1;
    
    npcGroup.add(axeHandle);
  }
  
  // Animation data for the NPC
  npcGroup.userData.animation = {
    walkSpeed: 0.01,
    turnSpeed: 0.02,
    idleTime: 0,
    walkTime: 0,
    maxIdleTime: 200 + Math.floor(rng.random() * 300),
    maxWalkTime: 100 + Math.floor(rng.random() * 200),
    direction: new THREE.Vector3(rng.random() - 0.5, 0, rng.random() - 0.5).normalize(),
    state: 'idle'
  };
  
  // Make NPC interactive
  npcGroup.userData.isInteractive = true;
  npcGroup.userData.type = 'npc';
  npcGroup.userData.name = npcName;
  npcGroup.userData.interaction = {
    type: 'talk',
    messages: npcDialog,
    currentMessage: 0,
    cooldown: 3000 // 3 seconds between interactions
  };
  
  // Add dialog to the NPC
  if (npcType === 'mage' && rng.random() > 0.7) {
    npcGroup.userData.interaction.hasQuest = true;
    npcGroup.userData.interaction.questDetails = {
      name: 'The Magical Anomaly',
      description: 'Investigate the strange magical portal that has appeared.',
      reward: { type: 'magical_essence', amount: 5 }
    };
  }
  
  return npcGroup;
}

// Create a resource node
function createResourceNode(terrainType, rng) {
  const nodeGroup = new THREE.Group();
  
  // Determine node type and properties based on terrain
  let nodeType, nodeColor, nodeName, nodeResource;
  
  switch (terrainType) {
    case TERRAIN_TYPES.GRASS:
      nodeType = rng.random() > 0.5 ? 'herbs' : 'flowers';
      nodeColor = nodeType === 'herbs' ? 0x32CD32 : 0xFF69B4;
      nodeName = nodeType === 'herbs' ? 'Medicinal Herbs' : 'Wildflowers';
      nodeResource = nodeType === 'herbs' ? 'medicinal_herb' : 'flower_petals';
      break;
    case TERRAIN_TYPES.FOREST:
      nodeType = rng.random() > 0.5 ? 'wood' : 'mushrooms';
      nodeColor = nodeType === 'wood' ? 0x8B4513 : 0xFF8C00;
      nodeName = nodeType === 'wood' ? 'Ancient Wood' : 'Glowing Mushrooms';
      nodeResource = nodeType === 'wood' ? 'ancient_wood' : 'glowing_mushroom';
      break;
    case TERRAIN_TYPES.HILLS:
      nodeType = 'ore';
      nodeColor = rng.random() > 0.7 ? 0xFFD700 : 0xC0C0C0;
      nodeName = rng.random() > 0.7 ? 'Gold Vein' : 'Silver Vein';
      nodeResource = rng.random() > 0.7 ? 'gold_ore' : 'silver_ore';
      break;
    case TERRAIN_TYPES.DESERT:
      nodeType = rng.random() > 0.5 ? 'cactus' : 'fossil';
      nodeColor = nodeType === 'cactus' ? 0x2E8B57 : 0xF5F5DC;
      nodeName = nodeType === 'cactus' ? 'Desert Cactus' : 'Ancient Fossil';
      nodeResource = nodeType === 'cactus' ? 'cactus_fruit' : 'fossil_fragment';
      break;
    case TERRAIN_TYPES.MOUNTAINS:
      nodeType = rng.random() > 0.7 ? 'crystal' : 'stone';
      nodeColor = nodeType === 'crystal' ? 0x4169E1 : 0x708090;
      nodeName = nodeType === 'crystal' ? 'Mountain Crystal' : 'Dense Stone';
      nodeResource = nodeType === 'crystal' ? 'mountain_crystal' : 'dense_stone';
      break;
    case TERRAIN_TYPES.MAGICAL:
      nodeType = rng.random() > 0.5 ? 'essence' : 'artifact';
      nodeColor = nodeType === 'essence' ? 0xFF00FF : 0x00FFFF;
      nodeName = nodeType === 'essence' ? 'Magical Essence' : 'Ancient Artifact';
      nodeResource = nodeType === 'essence' ? 'magical_essence' : 'artifact_fragment';
      break;
    default:
      nodeType = 'stone';
      nodeColor = 0x808080;
      nodeName = 'Stone';
      nodeResource = 'stone';
  }
  
  // Create the base node model based on type
  let mainMesh;
  
  if (nodeType === 'ore' || nodeType === 'stone') {
    // Create a rock with embedded ore
    const rockGeometry = new THREE.DodecahedronGeometry(0.7, 0);
    const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x808080 });
    mainMesh = new THREE.Mesh(rockGeometry, rockMaterial);
    
    // Add ore veins
    const oreCount = 3 + Math.floor(rng.random() * 4);
    for (let i = 0; i < oreCount; i++) {
      const oreGeometry = new THREE.SphereGeometry(0.2, 8, 8);
      const oreMaterial = new THREE.MeshStandardMaterial({ 
        color: nodeColor,
        roughness: 0.3,
        metalness: 0.8,
        emissive: nodeColor,
        emissiveIntensity: 0.2
      });
      const ore = new THREE.Mesh(oreGeometry, oreMaterial);
      
      // Position ore veins on rock surface
      const phi = rng.random() * Math.PI;
      const theta = rng.random() * Math.PI * 2;
      
      ore.position.x = 0.5 * Math.sin(phi) * Math.cos(theta);
      ore.position.y = 0.5 * Math.sin(phi) * Math.sin(theta);
      ore.position.z = 0.5 * Math.cos(phi);
      
      mainMesh.add(ore);
    }
  } else if (nodeType === 'wood') {
    // Create a fallen log
    const logGeometry = new THREE.CylinderGeometry(0.3, 0.3, 2, 8);
    const logMaterial = new THREE.MeshStandardMaterial({ color: nodeColor });
    mainMesh = new THREE.Mesh(logGeometry, logMaterial);
    mainMesh.rotation.x = Math.PI / 2;
    mainMesh.rotation.z = rng.random() * Math.PI;
  } else if (nodeType === 'herbs' || nodeType === 'flowers') {
    // Create a plant cluster
    const baseGeometry = new THREE.CylinderGeometry(0.4, 0.5, 0.2, 8);
    const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x3B7302 });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    
    mainMesh = new THREE.Group();
    mainMesh.add(base);
    
    // Add foliage
    const plantCount = 5 + Math.floor(rng.random() * 5);
    for (let i = 0; i < plantCount; i++) {
      let plantGeometry;
      
      if (nodeType === 'herbs') {
        plantGeometry = new THREE.ConeGeometry(0.1, 0.4, 4);
      } else {
        // Flowers
        plantGeometry = new THREE.SphereGeometry(0.15, 8, 4);
      }
      
      const plantMaterial = new THREE.MeshStandardMaterial({ color: nodeColor, roughness: 0.8, metalness: 0.1 });
      const plant = new THREE.Mesh(plantGeometry, plantMaterial);
      
      // Position within cluster
      const angle = (i / plantCount) * Math.PI * 2;
      const radius = 0.2 + rng.random() * 0.2;
      plant.position.x = Math.cos(angle) * radius;
      plant.position.z = Math.sin(angle) * radius;
      plant.position.y = 0.2;
      
      if (nodeType === 'herbs') {
        plant.rotation.x = (rng.random() - 0.5) * 0.3;
        plant.rotation.z = (rng.random() - 0.5) * 0.3;
      }
      
      mainMesh.add(plant);
    }
  } else if (nodeType === 'mushrooms') {
    // Create mushroom cluster
    mainMesh = new THREE.Group();
    
    // Add a base
    const baseGeometry = new THREE.CylinderGeometry(0.4, 0.5, 0.1, 8);
    const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x3B2F2F });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    mainMesh.add(base);
    
    // Add mushrooms
    const mushroomCount = 4 + Math.floor(rng.random() * 5);
    for (let i = 0; i < mushroomCount; i++) {
      // Stem
      const stemGeometry = new THREE.CylinderGeometry(0.05, 0.07, 0.3, 8);
      const stemMaterial = new THREE.MeshStandardMaterial({ color: 0xECECEC });
      const stem = new THREE.Mesh(stemGeometry, stemMaterial);
      
      // Cap
      const capGeometry = new THREE.ConeGeometry(0.15, 0.15, 8, 1, true);
      const capMaterial = new THREE.MeshStandardMaterial({ 
        color: nodeColor,
        emissive: nodeColor,
        emissiveIntensity: 0.2
      });
      const cap = new THREE.Mesh(capGeometry, capMaterial);
      cap.position.y = 0.2;
      cap.rotation.x = Math.PI;
      
      // Group mushroom parts
      const mushroom = new THREE.Group();
      mushroom.add(stem);
      mushroom.add(cap);
      
      // Position within cluster
      const angle = (i / mushroomCount) * Math.PI * 2;
      const radius = 0.1 + rng.random() * 0.2;
      mushroom.position.x = Math.cos(angle) * radius;
      mushroom.position.z = Math.sin(angle) * radius;
      mushroom.position.y = 0.05;
      mushroom.scale.set(
        0.7 + rng.random() * 0.6,
        0.7 + rng.random() * 0.6,
        0.7 + rng.random() * 0.6
      );
      
      mainMesh.add(mushroom);
    }
    
    // Add slight glow
    const mushroomLight = new THREE.PointLight(nodeColor, 0.5, 1);
    mushroomLight.position.y = 0.2;
    mainMesh.add(mushroomLight);
  } else if (nodeType === 'crystal' || nodeType === 'essence') {
    // Create crystal formation
    mainMesh = new THREE.Group();
    
    // Add a base
    const baseGeometry = new THREE.CylinderGeometry(0.4, 0.5, 0.2, 8);
    const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x303030 });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    mainMesh.add(base);
    
    // Add crystals
    const crystalCount = 4 + Math.floor(rng.random() * 4);
    for (let i = 0; i < crystalCount; i++) {
      const crystalGeometry = new THREE.ConeGeometry(0.1, 0.4, 5);
      const crystalMaterial = new THREE.MeshStandardMaterial({ 
        color: nodeColor,
        transparent: true,
        opacity: 0.8,
        roughness: 0.2,
        metalness: 0.8,
        emissive: nodeColor,
        emissiveIntensity: 0.5
      });
      
      const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial);
      
      // Position within formation
      const angle = (i / crystalCount) * Math.PI * 2;
      const radius = 0.2;
      crystal.position.x = Math.cos(angle) * radius;
      crystal.position.z = Math.sin(angle) * radius;
      crystal.position.y = 0.1;
      
      // Rotate crystals in various directions
      crystal.rotation.x = (rng.random() - 0.5) * 0.5;
      crystal.rotation.z = (rng.random() - 0.5) * 0.5;
      
      crystal.scale.set(
        0.7 + rng.random() * 0.6,
        0.7 + rng.random() * 1.2,
        0.7 + rng.random() * 0.6
      );
      
      mainMesh.add(crystal);
    }
    
    // Add glow effect
    const crystalLight = new THREE.PointLight(nodeColor, 1, 2);
    crystalLight.position.y = 0.3;
    mainMesh.add(crystalLight);
  } else if (nodeType === 'cactus') {
    // Create harvestable cactus
    const bodyGeometry = new THREE.CylinderGeometry(0.2, 0.25, 0.8, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x2F4F2F });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    
    mainMesh = new THREE.Group();
    mainMesh.add(body);
    
    // Add cactus fruits
    const fruitCount = 2 + Math.floor(rng.random() * 3);
    for (let i = 0; i < fruitCount; i++) {
      const fruitGeometry = new THREE.SphereGeometry(0.1, 8, 8);
      const fruitMaterial = new THREE.MeshStandardMaterial({ color: 0xFF0000 });
      const fruit = new THREE.Mesh(fruitGeometry, fruitMaterial);
      
      // Position fruit on cactus
      const angle = (i / fruitCount) * Math.PI * 2;
      fruit.position.x = Math.cos(angle) * 0.2;
      fruit.position.z = Math.sin(angle) * radius;
      fruit.position.y = 0.1 + rng.random() * 0.4;
      
      mainMesh.add(fruit);
    }
  } else if (nodeType === 'artifact' || nodeType === 'fossil') {
    // Create partially buried artifact/fossil
    const groundRadius = 0.5;
    const groundGeometry = new THREE.CylinderGeometry(groundRadius, groundRadius, 0.1, 8);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
      color: terrainType === TERRAIN_TYPES.DESERT ? 0xD2B48C : 0x6B8E23
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    
    mainMesh = new THREE.Group();
    mainMesh.add(ground);
    
    let artifact;
    if (nodeType === 'artifact') {
      // Magical artifact (random shape)
      const shapeType = Math.floor(rng.random() * 3);
      let artifactGeometry;
      
      if (shapeType === 0) {
        artifactGeometry = new THREE.TorusGeometry(0.2, 0.05, 8, 16);
      } else if (shapeType === 1) {
        artifactGeometry = new THREE.OctahedronGeometry(0.25, 0);
      } else {
        artifactGeometry = new THREE.TetrahedronGeometry(0.3, 0);
      }
      
      const artifactMaterial = new THREE.MeshStandardMaterial({
        color: nodeColor,
        roughness: 0.3,
        metalness: 0.7,
        emissive: nodeColor,
        emissiveIntensity: 0.3
      });
      
      artifact = new THREE.Mesh(artifactGeometry, artifactMaterial);
    } else {
      // Fossil (bone shape)
      artifact = new THREE.Group();
      
      // Main bone part
      const boneGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8);
      const boneMaterial = new THREE.MeshStandardMaterial({ color: nodeColor });
      const bone = new THREE.Mesh(boneGeometry, boneMaterial);
      artifact.add(bone);
      
      // Bone ends
      const endGeometry = new THREE.SphereGeometry(0.12, 8, 8);
      const end1 = new THREE.Mesh(endGeometry, boneMaterial);
      end1.position.y = 0.25;
      artifact.add(end1);
      
      const end2 = new THREE.Mesh(endGeometry, boneMaterial);
      end2.position.y = -0.25;
      artifact.add(end2);
      
      // Rotate bone to lie flat
      artifact.rotation.x = Math.PI / 2;
    }
    
    // Position artifact partially buried
    artifact.position.y = 0.1;
    artifact.rotation.y = rng.random() * Math.PI;
    
    mainMesh.add(artifact);
  } else {
    // Default resource node
    const nodeGeometry = new THREE.BoxGeometry(0.8, 0.5, 0.8);
    const nodeMaterial = new THREE.MeshStandardMaterial({ color: nodeColor });
    mainMesh = new THREE.Mesh(nodeGeometry, nodeMaterial);
  }
  
  mainMesh.position.y = 0;
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  
  nodeGroup.add(mainMesh);
  
  // Make resource node interactive
  nodeGroup.userData.isInteractive = true;
  nodeGroup.userData.type = 'resource';
  nodeGroup.userData.name = nodeName;
  nodeGroup.userData.interaction = {
    type: 'harvest',
    message: `Harvested ${nodeName}`,
    resource: nodeResource,
    amount: 1 + Math.floor(rng.random() * 3),
    cooldown: 60000 // 1 minute respawn
  };
  
  return nodeGroup;
}

// Create a special area based on terrain type
function createSpecialArea(terrainType, rng) {
  const areaGroup = new THREE.Group();
  
  // Determine area type based on terrain
  let areaType, areaName, areaDescription;
  
  switch (terrainType) {
    case TERRAIN_TYPES.GRASS:
      areaType = 'fairy_circle';
      areaName = 'Fairy Circle';
      areaDescription = 'A magical circle of mushrooms. Legend says fairies dance here at night.';
      break;
    case TERRAIN_TYPES.FOREST:
      areaType = 'ancient_shrine';
      areaName = 'Ancient Forest Shrine';
      areaDescription = 'A shrine dedicated to the spirits of the forest.';
      break;
    case TERRAIN_TYPES.HILLS:
      areaType = 'hidden_cave';
      areaName = 'Hidden Cave Entrance';
      areaDescription = 'A small cave entrance leading underground.';
      break;
    case TERRAIN_TYPES.DESERT:
      areaType = 'oasis';
      areaName = 'Desert Oasis';
      areaDescription = 'A refreshing pool of water in the harsh desert.';
      break;
    case TERRAIN_TYPES.MOUNTAINS:
      areaType = 'mountain_altar';
      areaName = 'Mountain Peak Altar';
      areaDescription = 'An ancient altar built at the highest point to honor the sky gods.';
      break;
    case TERRAIN_TYPES.MAGICAL:
      areaType = 'arcane_circle';
      areaName = 'Arcane Summoning Circle';
      areaDescription = 'A mysterious circle of runes used for powerful magic.';
      break;
    default:
      areaType = 'strange_stones';
      areaName = 'Strange Stone Formation';
      areaDescription = 'An unusual arrangement of stones.';
  }
  
  // Create area based on type
  if (areaType === 'fairy_circle') {
    // Create ground with special grass
    const groundGeometry = new THREE.CylinderGeometry(5, 5, 0.1, 16);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x7cfc00,
      roughness: 0.8
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    areaGroup.add(ground);
    
    // Add circle of mushrooms
    const mushroomCount = 12;
    for (let i = 0; i < mushroomCount; i++) {
      const angle = (i / mushroomCount) * Math.PI * 2;
      const radius = 4.5;
      
      const stemGeometry = new THREE.CylinderGeometry(0.1, 0.15, 0.5, 8);
      const stemMaterial = new THREE.MeshStandardMaterial({ color: 0xFFFFFF });
      const stem = new THREE.Mesh(stemGeometry, stemMaterial);
      
      const capGeometry = new THREE.SphereGeometry(0.3, 8, 8);
      capGeometry.scale(1, 0.5, 1);
      
      const capMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xFF0000,
        roughness: 0.7
      });
      const cap = new THREE.Mesh(capGeometry, capMaterial);
      cap.position.y = 0.35;
      
      const mushroom = new THREE.Group();
      mushroom.add(stem);
      mushroom.add(cap);
      
      mushroom.position.x = Math.cos(angle) * radius;
      mushroom.position.z = Math.sin(angle) * radius;
      mushroom.position.y = 0.05;
      
      // Vary mushroom sizes slightly
      const scale = 0.8 + rng.random() * 0.4;
      mushroom.scale.set(scale, scale, scale);
      
      areaGroup.add(mushroom);
    }
    
    // Add flowers inside the circle
    for (let i = 0; i < 20; i++) {
      const angle = rng.random() * Math.PI * 2;
      const radius = rng.random() * 4;
      
      const flowerGeometry = new THREE.SphereGeometry(0.15, 8, 4);
      const flowerMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xFFFF00,
        roughness: 0.8
      });
      
      const flower = new THREE.Mesh(flowerGeometry, flowerMaterial);
      flower.position.x = Math.cos(angle) * radius;
      flower.position.z = Math.sin(angle) * radius;
      flower.position.y = 0.15;
      
      areaGroup.add(flower);
    }
    
    // Add subtle fairy lights
    for (let i = 0; i < 8; i++) {
      const angle = rng.random() * Math.PI * 2;
      const radius = rng.random() * 3.5;
      
      const light = new THREE.PointLight(0xFFFFAA, 0.5, 3);
      light.position.x = Math.cos(angle) * radius;
      light.position.z = Math.sin(angle) * radius;
      light.position.y = 0.5 + rng.random() * 1;
      
      areaGroup.add(light);
    }
    
  } else if (areaType === 'ancient_shrine') {
    // Create a small stone shrine
    
    // Base platform
    const baseGeometry = new THREE.CylinderGeometry(3, 3.2, 0.5, 8);
    const stoneMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x808080,
      roughness: 0.9
    });
    const base = new THREE.Mesh(baseGeometry, stoneMaterial);
    areaGroup.add(base);
    
    // Steps
    const stepGeometry = new THREE.CylinderGeometry(2.2, 2.5, 0.3, 8);
    const step = new THREE.Mesh(stepGeometry, stoneMaterial);
    step.position.y = 0.4;
    areaGroup.add(step);
    
    // Central altar
    const altarBaseGeometry = new THREE.BoxGeometry(1.5, 0.8, 1.5);
    const altarBase = new THREE.Mesh(altarBaseGeometry, stoneMaterial);
    altarBase.position.y = 0.8;
    areaGroup.add(altarBase);
    
    // Altar top
    const altarTopGeometry = new THREE.BoxGeometry(1.8, 0.2, 1.8);
    const altarTop = new THREE.Mesh(altarTopGeometry, stoneMaterial);
    altarTop.position.y = 1.3;
    areaGroup.add(altarTop);
    
    // Add ancient symbols
    const symbolGeometry = new THREE.BoxGeometry(0.5, 0.1, 0.5);
    const symbolMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      roughness: 0.7
    });
    
    const symbol = new THREE.Mesh(symbolGeometry, symbolMaterial);
    symbol.position.y = 1.45;
    areaGroup.add(symbol);
    
    // Add stone pillars around the shrine
    const pillarCount = 4;
    for (let i = 0; i < pillarCount; i++) {
      const angle = (i / pillarCount) * Math.PI * 2;
      const radius = 2.5;
      
      const pillarGeometry = new THREE.CylinderGeometry(0.2, 0.25, 2 + rng.random(), 6);
      const pillar = new THREE.Mesh(pillarGeometry, stoneMaterial);
      
      pillar.position.x = Math.cos(angle) * radius;
      pillar.position.z = Math.sin(angle) * radius;
      pillar.position.y = 1;
      
      areaGroup.add(pillar);
    }
    
    // Add shrine offering
    const offeringGeometry = new THREE.SphereGeometry(0.3, 8, 8);
    const offeringMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFD700,
      roughness: 0.3,
      metalness: 0.8,
      emissive: 0xFFD700,
      emissiveIntensity: 0.3
    });
    
    const offering = new THREE.Mesh(offeringGeometry, offeringMaterial);
    offering.position.y = 1.5;
    offering.scale.y = 0.5;
    areaGroup.add(offering);
    
    // Add subtle light to the offering
    const offeringLight = new THREE.PointLight(0xFFD700, 1, 5);
    offeringLight.position.y = 1.7;
    areaGroup.add(offeringLight);
    
  } else if (areaType === 'hidden_cave') {
    // Create a cave entrance in a hillside
    
    // Hill
    const hillGeometry = new THREE.SphereGeometry(5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const hillMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      roughness: 0.9
    });
    const hill = new THREE.Mesh(hillGeometry, hillMaterial);
    hill.position.y = 0;
    hill.rotation.x = Math.PI;
    areaGroup.add(hill);
    
    // Cave entrance
    const entranceGeometry = new THREE.CylinderGeometry(1.5, 1.5, 3, 16, 1, true, Math.PI / 4, Math.PI / 2);
    const entranceMaterial = new THREE.MeshStandardMaterial({
      color: 0x000000,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.9
    });
    const entrance = new THREE.Mesh(entranceGeometry, entranceMaterial);
    entrance.position.set(0, 1.5, -2);
    entrance.rotation.x = Math.PI / 2;
    areaGroup.add(entrance);
    
    // Add cave details
    const stoneCount = 5;
    for (let i = 0; i < stoneCount; i++) {
      const stoneGeometry = new THREE.DodecahedronGeometry(0.3 + rng.random() * 0.3, 0);
      const stoneMaterial = new THREE.MeshStandardMaterial({
        color: 0x808080,
        roughness: 0.8
      });
      const stone = new THREE.Mesh(stoneGeometry, stoneMaterial);
      
      stone.position.x = -1 + rng.random() * 2;
      stone.position.z = -3 + rng.random() * 1;
      stone.position.y = 0.3;
      
      areaGroup.add(stone);
    }
    
    // Add subtle light from the cave
    const caveLight = new THREE.PointLight(0x0000FF, 0.5, 5);
    caveLight.position.set(0, 1, -4);
    areaGroup.add(caveLight);
    
  } else if (areaType === 'oasis') {
    // Create an oasis with water and palm trees
    
    // Ground
    const groundGeometry = new THREE.CylinderGeometry(6, 6, 0.5, 16);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0xD2B48C,
      roughness: 0.8
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.position.y = -0.25;
    areaGroup.add(ground);
    
    // Water pool
    const waterGeometry = new THREE.CylinderGeometry(3, 3, 0.3, 16);
    const waterMaterial = new THREE.MeshStandardMaterial({
      color: 0x4169E1,
      transparent: true,
      opacity: 0.8,
      roughness: 0.1,
      metalness: 0.3
    });
    const water = new THREE.Mesh(waterGeometry, waterMaterial);
    water.position.y = 0.05;
    areaGroup.add(water);
    
    // Add palm trees
    const treeCount = 5;
    for (let i = 0; i < treeCount; i++) {
      const angle = (i / treeCount) * Math.PI * 2 + rng.random() * 0.3;
      const radius = 3.5 + rng.random() * 1.5;
      
      // Trunk
      const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.3, 3 + rng.random() * 2, 8);
      const trunkMaterial = new THREE.MeshStandardMaterial({
        color: 0x8B4513,
        roughness: 0.8
      });
      const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
      
      trunk.position.x = Math.cos(angle) * radius;
      trunk.position.z = Math.sin(angle) * radius;
      trunk.position.y = 1.5;
      
      // Bend trunk slightly
      trunk.rotation.x = (rng.random() - 0.5) * 0.2;
      trunk.rotation.z = (rng.random() - 0.5) * 0.2;
      
      areaGroup.add(trunk);
      
      // Palm leaves
      const leafCount = 5 + Math.floor(rng.random() * 3);
      for (let j = 0; j < leafCount; j++) {
        const leafAngle = (j / leafCount) * Math.PI * 2;
        
        const leafGeometry = new THREE.PlaneGeometry(2, 0.5, 1, 1);
        const leafMaterial = new THREE.MeshStandardMaterial({
          color: 0x2E8B57,
          side: THREE.DoubleSide,
          roughness: 0.8
        });
        
        const leaf = new THREE.Mesh(leafGeometry, leafMaterial);
        
        // Position at top of trunk
        leaf.position.y = 1.5;
        
        // Rotate leaf outward
        leaf.rotation.x = -Math.PI / 4;
        leaf.rotation.y = leafAngle;
        
        trunk.add(leaf);
      }
    }
    
    // Add small grass/plants around the water
    for (let i = 0; i < 20; i++) {
      const angle = rng.random() * Math.PI * 2;
      const radius = 3 + rng.random() * 0.5;
      
      const grassGeometry = new THREE.PlaneGeometry(0.5, 0.5);
      const grassMaterial = new THREE.MeshStandardMaterial({
        color: 0x3CB371,
        side: THREE.DoubleSide,
        roughness: 0.8
      });
      
      const grass = new THREE.Mesh(grassGeometry, grassMaterial);
      grass.position.x = Math.cos(angle) * radius;
      grass.position.z = Math.sin(angle) * radius;
      grass.position.y = 0.25;
      grass.rotation.x = -Math.PI / 2;
      grass.rotation.z = rng.random() * Math.PI;
      
      areaGroup.add(grass);
    }
    
  } else if (areaType === 'mountain_altar') {
    // Create a mountain top altar
    
    // Mountain peak base
    const peakGeometry = new THREE.ConeGeometry(6, 4, 8);
    const rockMaterial = new THREE.MeshStandardMaterial({
      color: 0x808080,
      roughness: 0.9
    });
    const peak = new THREE.Mesh(peakGeometry, rockMaterial);
    peak.position.y = -2;
    areaGroup.add(peak);
    
    // Flat platform
    const platformGeometry = new THREE.CylinderGeometry(3, 3, 0.5, 8);
    const platform = new THREE.Mesh(platformGeometry, rockMaterial);
    platform.position.y = 0;
    areaGroup.add(platform);
    
    // Central altar stone
    const altarGeometry = new THREE.BoxGeometry(1.5, 2, 1);
    const altarMaterial = new THREE.MeshStandardMaterial({
      color: 0x696969,
      roughness: 0.8
    });
    const altar = new THREE.Mesh(altarGeometry, altarMaterial);
    altar.position.y = 1;
    areaGroup.add(altar);
    
    // Stone circle
    const stoneCount = 7;
    for (let i = 0; i < stoneCount; i++) {
      const angle = (i / stoneCount) * Math.PI * 2;
      const radius = 2.5;
      
      const stoneGeometry = new THREE.BoxGeometry(0.5, 1.5 + rng.random(), 0.5);
      const stone = new THREE.Mesh(stoneGeometry, altarMaterial);
      
      stone.position.x = Math.cos(angle) * radius;
      stone.position.z = Math.sin(angle) * radius;
      stone.position.y = 0.75;
      
      // Slight random rotation
      stone.rotation.y = rng.random() * Math.PI * 0.2;
      
      areaGroup.add(stone);
    }
    
    // Add snow effects
    const snowGeometry = new THREE.PlaneGeometry(10, 10);
    const snowMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      roughness: 0.8,
      transparent: true,
      opacity: 0.8
    });
    const snow = new THREE.Mesh(snowGeometry, snowMaterial);
    snow.rotation.x = -Math.PI / 2;
    snow.position.y = 0.01;
    areaGroup.add(snow);
    
    // Add a glowing orb at the altar
    const orbGeometry = new THREE.SphereGeometry(0.3, 16, 16);
    const orbMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      emissive: 0xFFFFFF,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.9
    });
    const orb = new THREE.Mesh(orbGeometry, orbMaterial);
    orb.position.y = 2.3;
    areaGroup.add(orb);
    
    // Add light
    const orbLight = new THREE.PointLight(0xFFFFFF, 1, 10);
    orbLight.position.y = 2.3;
    areaGroup.add(orbLight);
    
  } else if (areaType === 'arcane_circle') {
    // Create a magical summoning circle
    
    // Base
    const baseGeometry = new THREE.CylinderGeometry(5, 5, 0.2, 32);
    const baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x9370DB,
      roughness: 0.7,
      metalness: 0.3
    });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    areaGroup.add(base);
    
    // Magic circle
    const circleGeometry = new THREE.RingGeometry(3, 4, 32);
    const circleMaterial = new THREE.MeshStandardMaterial({
      color: 0x00FFFF,
      emissive: 0x00FFFF,
      emissiveIntensity: 0.5,
      side: THREE.DoubleSide
    });
    const circle = new THREE.Mesh(circleGeometry, circleMaterial);
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = 0.11;
    areaGroup.add(circle);
    
    // Inner circle
    const innerCircleGeometry = new THREE.RingGeometry(1, 1.5, 32);
    const innerCircle = new THREE.Mesh(innerCircleGeometry, circleMaterial);
    innerCircle.rotation.x = -Math.PI / 2;
    innerCircle.position.y = 0.12;
    areaGroup.add(innerCircle);
    
    // Add rune stones around the circle
    const runeCount = 5;
    for (let i = 0; i < runeCount; i++) {
      const angle = (i / runeCount) * Math.PI * 2;
      const radius = 3.5;
      
      const runeGeometry = new THREE.BoxGeometry(0.5, 0.8, 0.2);
      const runeMaterial = new THREE.MeshStandardMaterial({
        color: 0x4B0082,
        roughness: 0.7,
        emissive: 0x4B0082,
        emissiveIntensity: 0.2
      });
      const rune = new THREE.Mesh(runeGeometry, runeMaterial);
      
      rune.position.x = Math.cos(angle) * radius;
      rune.position.z = Math.sin(angle) * radius;
      rune.position.y = 0.4;
      rune.rotation.y = angle;
      
      areaGroup.add(rune);
    }
    
    // Add floating crystals
    const crystalCount = 3;
    for (let i = 0; i < crystalCount; i++) {
      const angle = (i / crystalCount) * Math.PI * 2;
      const radius = 2;
      
      const crystalGeometry = new THREE.DodecahedronGeometry(0.3, 0);
      const crystalMaterial = new THREE.MeshStandardMaterial({
        color: 0x00FFFF,
        transparent: true,
        opacity: 0.8,
        roughness: 0.2,
        metalness: 0.8,
        emissive: 0x00FFFF,
        emissiveIntensity: 0.5
      });
      const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial);
      
      crystal.position.x = Math.cos(angle) * radius;
      crystal.position.z = Math.sin(angle) * radius;
      crystal.position.y = 1.5;
      
      // Add animation data
      crystal.userData.animation = {
        floatY: crystal.position.y,
        rotationSpeed: 0.02,
        floatSpeed: 0.01,
        floatRange: 0.3
      };
      
      areaGroup.add(crystal);
      
      // Add light
      const crystalLight = new THREE.PointLight(0x00FFFF, 0.7, 3);
      crystal.add(crystalLight);
    }
    
    // Central energy beam
    const beamGeometry = new THREE.CylinderGeometry(0.2, 0.2, 5, 8);
    const beamMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      emissive: 0xFFFFFF,
      emissiveIntensity: 1,
      transparent: true,
      opacity: 0.6
    });
    const beam = new THREE.Mesh(beamGeometry, beamMaterial);
    beam.position.y = 2.5;
    areaGroup.add(beam);
    
    // Strong central light
    const centralLight = new THREE.PointLight(0x00FFFF, 2, 10);
    centralLight.position.y = 1;
    areaGroup.add(centralLight);
    
  } else {
    // Default: Strange stone formation (like a mini Stonehenge)
    // Base
    const baseGeometry = new THREE.CylinderGeometry(5, 5, 0.5, 16);
    const baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      roughness: 0.9
    });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    base.position.y = -0.25;
    areaGroup.add(base);
    
    // Stone circle
    const stoneCircleRadius = 4;
    const stoneCount = 8;
    
    for (let i = 0; i < stoneCount; i++) {
      const angle = (i / stoneCount) * Math.PI * 2;
      
      const stoneGeometry = new THREE.BoxGeometry(1, 2 + rng.random() * 2, 0.5);
      const stoneMaterial = new THREE.MeshStandardMaterial({
        color: 0x696969,
        roughness: 0.9
      });
      const stone = new THREE.Mesh(stoneGeometry, stoneMaterial);
      
      stone.position.x = Math.cos(angle) * stoneCircleRadius;
      stone.position.z = Math.sin(angle) * stoneCircleRadius;
      stone.position.y = 1;
      stone.rotation.y = angle + Math.PI / 2;
      
      areaGroup.add(stone);
      
      // Add connecting stones on top (lintels) for some pairs
      if (i % 2 === 0 && i < stoneCount - 1) {
        const lintelGeometry = new THREE.BoxGeometry(stoneCircleRadius * 0.8, 0.5, 0.5);
        const lintel = new THREE.Mesh(lintelGeometry, stoneMaterial);
        
        const nextAngle = ((i + 1) / stoneCount) * Math.PI * 2;
        const midAngle = (angle + nextAngle) / 2;
        
        lintel.position.x = Math.cos(midAngle) * stoneCircleRadius;
        lintel.position.z = Math.sin(midAngle) * stoneCircleRadius;
        lintel.position.y = 2.5;
        lintel.rotation.y = midAngle + Math.PI / 2;
        
        areaGroup.add(lintel);
      }
    }
    
    // Central altar stone
    const altarGeometry = new THREE.BoxGeometry(2, 1, 2);
    const altar = new THREE.Mesh(altarGeometry, new THREE.MeshStandardMaterial({
      color: 0x505050,
      roughness: 0.9
    }));
    altar.position.y = 0.5;
    areaGroup.add(altar);
  }
  
  // Make the special area interactive
  areaGroup.userData.isInteractive = true;
  areaGroup.userData.type = 'specialArea';
  areaGroup.userData.name = areaName;
  areaGroup.userData.description = areaDescription;
  areaGroup.userData.interaction = {
    type: 'discover',
    message: `Discovered ${areaName}`,
    description: areaDescription,
    rewards: {
      xp: 50 + Math.floor(rng.random() * 50),
      special: true
    },
    discovered: false,
    cooldown: 3600000 // 1 hour cooldown for discovery rewards
  };
  
  return areaGroup;
}

// Update animation for interactive objects
export function updateInteractiveObjects(scene, deltaTime) {
  scene.traverse((object) => {
    // Update floating/rotating objects
    if (object.userData.animation) {
      const anim = object.userData.animation;
      
      // Handle rotation
      if (anim.rotationSpeed) {
        object.rotation.y += anim.rotationSpeed * deltaTime;
      }
      
      // Handle floating
      if (anim.floatSpeed && anim.floatRange) {
        // Use sine wave for smooth floating
        object.position.y = anim.floatY + Math.sin(performance.now() * 0.001 * anim.floatSpeed) * anim.floatRange;
      }
    }
    
    // Update NPCs
    if (object.userData.type === 'npc') {
      const npc = object.userData.animation;
      
      if (npc.state === 'idle') {
        npc.idleTime += deltaTime;
        
        // After idling for a while, start walking
        if (npc.idleTime > npc.maxIdleTime) {
          npc.state = 'walking';
          npc.idleTime = 0;
          
          // Choose a new random direction
          npc.direction.set(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
          
          // Rotate NPC to face walking direction
          const angle = Math.atan2(npc.direction.x, npc.direction.z);
          object.rotation.y = angle;
        }
      } else if (npc.state === 'walking') {
        // Move NPC
        object.position.x += npc.direction.x * npc.walkSpeed * deltaTime;
        object.position.z += npc.direction.z * npc.walkSpeed * deltaTime;
        
        // Animate legs if NPC has them
        const leftLeg = object.getObjectByName("leftLeg");
        const rightLeg = object.getObjectByName("rightLeg");
        
        if (leftLeg && rightLeg) {
          const walkSpeed = 3;
          const walkAmplitude = 0.3;
          const animationPhase = performance.now() * 0.01 * walkSpeed;
          leftLeg.rotation.x = Math.sin(animationPhase) * walkAmplitude;
          rightLeg.rotation.x = Math.sin(animationPhase + Math.PI) * walkAmplitude;
        }
        
        npc.walkTime += deltaTime;
        
        // After walking for a while, return to idle
        if (npc.walkTime > npc.maxWalkTime) {
          npc.state = 'idle';
          npc.walkTime = 0;
          
          // Reset leg positions
          if (leftLeg && rightLeg) {
            leftLeg.rotation.x = 0;
            rightLeg.rotation.x = 0;
          }
        }
        
        // Stay within bounds of their area
        const maxDistance = 5;
        if (object.position.length() > maxDistance) {
          // Turn around if too far
          npc.direction.negate();
          const angle = Math.atan2(npc.direction.x, npc.direction.z);
          object.rotation.y = angle;
        }
      }
    }
  });
}

// Function to find the nearest interactive object to a position
export function findNearestInteractiveObject(scene, position, maxDistance = 3) {
  let nearestObject = null;
  let minDistance = maxDistance;
  
  scene.traverse((object) => {
    if (object.userData.isInteractive) {
      const distance = position.distanceTo(object.position);
      if (distance < minDistance) {
        minDistance = distance;
        nearestObject = object;
      }
    }
  });
  
  return nearestObject;
}

export function createClouds(scene) {
  // Use a deterministic random number generator for consistent cloud placement
  const cloudSeed = 67890;
  let rng = new MathRandom(cloudSeed);
  
  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, // Pure white
    opacity: 0.95, // Slightly increased opacity
    transparent: true,
    roughness: 0.9, // Increased roughness to make it less shiny
    metalness: 0.0,
    emissive: 0xcccccc, // Add slight emissive color to make it brighter
    emissiveIntensity: 0.2 // Subtle emission to enhance whiteness
  });
  
  for (let i = 0; i < 20; i++) {
    const cloudGroup = new THREE.Group();
    
    // Create cloud with multiple spheres
    const puffCount = 3 + Math.floor(rng.random() * 5);
    for (let j = 0; j < puffCount; j++) {
      const puffSize = 2 + rng.random() * 3;
      const puffGeometry = new THREE.SphereGeometry(puffSize, 7, 7);
      const puff = new THREE.Mesh(puffGeometry, cloudMaterial);
      
      puff.position.x = (rng.random() - 0.5) * 5;
      puff.position.y = (rng.random() - 0.5) * 2;
      puff.position.z = (rng.random() - 0.5) * 5;
      
      cloudGroup.add(puff);
    }
    
    // Position the cloud
    const angle = rng.random() * Math.PI * 2;
    const distance = 20 + rng.random() * 60;
    cloudGroup.position.x = Math.cos(angle) * distance;
    cloudGroup.position.z = Math.sin(angle) * distance;
    cloudGroup.position.y = 20 + rng.random() * 15;
    
    // Random rotation
    cloudGroup.rotation.y = rng.random() * Math.PI * 2;
    
    // Add to scene
    scene.add(cloudGroup);
  }
}

// Update terrain chunks based on player position
export function updateTerrain(scene, playerPosition) {
  // Convert player position to chunk coordinates
  const currentChunkX = Math.floor(playerPosition.x / CHUNK_SIZE);
  const currentChunkZ = Math.floor(playerPosition.z / CHUNK_SIZE);
  
  // Load chunks around player
  const chunksToKeep = {};
  
  for (let x = currentChunkX - RENDER_DISTANCE; x <= currentChunkX + RENDER_DISTANCE; x++) {
    for (let z = currentChunkZ - RENDER_DISTANCE; z <= currentChunkZ + RENDER_DISTANCE; z++) {
      const chunkId = `${x},${z}`;
      chunksToKeep[chunkId] = true;
      
      // Create chunk if it doesn't exist
      if (!loadedChunks[chunkId]) {
        createTerrainChunk(scene, x, z);
      }
    }
  }
  
  // Unload chunks that are too far
  for (const chunkId in loadedChunks) {
    if (!chunksToKeep[chunkId]) {
      scene.remove(loadedChunks[chunkId]);
      delete loadedChunks[chunkId];
    }
  }
}