// app/(tabs)/index.tsx
import { Video } from "expo-av";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { onAuthStateChanged, signInAnonymously, User } from "firebase/auth";
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";

import { auth, db, storage } from "../../firebase";

export default function HomeScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [file, setFile] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const contest = {
    productName: "Pepsi",
    productImage:
      "https://images.unsplash.com/photo-1504274066651-8d31d7ea9053?w=800",
    description:
      "Use everyday items around you to create that hoo'hah Ad for Pepsi.",
    prize: "Win an All-expenses-paid trip to Zanzibar 🌴",
    endTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
  };

  // --- Auth & Entries ---
  useEffect(() => {
    if (!auth.currentUser) signInAnonymously(auth).catch(console.error);

    const unsubscribeAuth = onAuthStateChanged(auth, setUser);

    const q = query(collection(db, "entries"), orderBy("votes", "desc"));
    const unsubscribeEntries = onSnapshot(q, (snap) => {
      setEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubscribeAuth();
      unsubscribeEntries();
    };
  }, []);

  // --- Pick Media ---
  const pickMedia = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.assets?.length) {
      const picked = result.assets[0];

      if (Platform.OS === "web" && picked.uri) {
        // Convert to File object for web
        const response = await fetch(picked.uri);
        const blob = await response.blob();
        const fileName = picked.uri.split("/").pop() || `file_${Date.now()}`;
        const fileObj = new File([blob], fileName, { type: blob.type });
        setFile({ ...picked, file: fileObj });
      } else {
        setFile(picked);
      }
    }
  };

  // --- Upload Entry with Progress ---
  const uploadEntry = async () => {
    if (!file || !user) return;
    setUploading(true);
    setUploadProgress(0);

    try {
      let uploadData;
      if (Platform.OS === "web") uploadData = file.file;
      else {
        const response = await fetch(file.uri);
        uploadData = await response.blob();
      }

      const storageRef = ref(storage, `entries/${user.uid}_${Date.now()}`);
      const uploadTask = uploadBytesResumable(storageRef, uploadData);

      uploadTask.on(
        "state_changed",
        (snapshot) => {
          const progress =
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        },
        (error) => {
          console.error("Upload failed:", error);
          Alert.alert("Upload failed", error.message);
          setUploading(false);
          setUploadProgress(0);
        },
        async () => {
          const url = await getDownloadURL(storageRef);
          await addDoc(collection(db, "entries"), {
            userId: user.uid,
            mediaUrl: url,
            mediaType: file.type?.includes("video") ? "video" : "photo",
            votes: 0,
            voters: [],
            createdAt: serverTimestamp(),
          });
          setFile(null);
          setUploadProgress(0);
          setUploading(false);
          Alert.alert("Success!", "Your silent ad is live!");
        }
      );
    } catch (e: any) {
      console.error("UPLOAD ERROR:", e);
      Alert.alert("Upload failed", e.message);
      setUploading(false);
      setUploadProgress(0);
    }
  };

  // --- Voting ---
  const vote = async (entry: any) => {
    if (!user) return;
    if (entry.userId === user.uid) {
      Alert.alert("You cannot vote for your own entry");
      return;
    }
    if (entry.voters?.includes(user.uid)) {
      Alert.alert("Already voted");
      return;
    }

    await updateDoc(doc(db, "entries", entry.id), {
      votes: entry.votes + 1,
      voters: arrayUnion(user.uid),
    });
  };

  // --- Countdown ---
  const formatTimeLeft = () => {
    const diff = contest.endTime.getTime() - Date.now();
    if (diff <= 0) return "Contest ended";
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${h}h ${m}m ${s}s`;
  };

  return (
    <ScrollView className="flex-1 bg-gray-900 p-4">
      {/* Profile Button */}
      <TouchableOpacity
        onPress={() => router.push("/profile")}
        className="absolute top-12 right-6 bg-blue-600 px-4 py-2 rounded-full z-10"
      >
        <Text className="text-white font-bold">👤 {user?.email || "Guest"}</Text>
      </TouchableOpacity>

      {/* Header */}
      <Text className="text-4xl font-bold text-white text-center mt-16 mb-6">
        Runam 🔥
      </Text>

      {/* Contest Card */}
      <View className="bg-black/30 rounded-2xl p-6 mb-8">
        <Image
          source={{ uri: contest.productImage }}
          className="w-full h-48 rounded-xl mb-4"
        />
        <Text className="text-white text-2xl font-bold mb-2">
          {contest.productName}
        </Text>
        <Text className="text-white mb-2">{contest.description}</Text>
        <Text className="text-yellow-400 font-bold mb-2">🏆 {contest.prize}</Text>
        <Text className="text-white">⏱ {formatTimeLeft()}</Text>
      </View>

      {/* Upload Section */}
      <View className="bg-gray-800/80 rounded-2xl p-6 mb-6">
        <Text className="text-white text-xl font-bold mb-4">
          Submit Your Silent Ad
        </Text>

        <TouchableOpacity
          onPress={pickMedia}
          className="bg-gray-700 py-3 rounded-lg mb-3"
        >
          <Text className="text-white text-center font-bold">
            Pick Photo or Video
          </Text>
        </TouchableOpacity>

        {file && (
          <Text className="text-white mb-2">
            Selected: {file.fileName || file.uri.split("/").pop()}
          </Text>
        )}

        {uploading && (
          <Text className="text-white mb-2">
            Uploading: {uploadProgress.toFixed(0)}%
          </Text>
        )}

        <TouchableOpacity
          onPress={uploadEntry}
          disabled={!file || uploading}
          className={`py-4 rounded-full ${
            uploading ? "bg-green-600 opacity-50" : "bg-green-500"
          }`}
        >
          <Text className="text-white text-center font-bold text-lg">
            {uploading ? "Uploading..." : "Submit Entry 🚀"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Leaderboard */}
      <Text className="text-3xl font-bold text-white text-center mb-4">
        Live Leaderboard
      </Text>

      {entries.map((entry) => (
        <View
          key={entry.id}
          className="bg-gray-700/80 rounded-2xl overflow-hidden mb-6"
        >
          {entry.mediaType === "video" ? (
            <Video
              source={{ uri: entry.mediaUrl }}
              style={{ width: "100%", height: 300 }}
              useNativeControls
              resizeMode="contain"
            />
          ) : (
            <Image
              source={{ uri: entry.mediaUrl }}
              className="w-full h-64"
            />
          )}
          <View className="flex-row justify-between items-center p-4">
            <Text className="text-white font-bold text-lg">
              ❤️ {entry.votes} Votes
            </Text>
            <TouchableOpacity
              onPress={() => vote(entry)}
              className="bg-red-600 px-6 py-2 rounded-full"
            >
              <Text className="text-white font-bold">
                {entry.voters?.includes(user?.uid) ? "Voted ❤️" : "Vote"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
